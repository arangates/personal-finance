import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { ledgerEntries, proofs, assets } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createLedgerEntrySchema = z.object({
  assetId: z.string(),
  timestamp: z.date().optional(),
  nativeValue: z.number().positive(),
  baseCurrencyValue: z.number().positive(),
  exchangeRateUsed: z.number().positive().default(1),
  proofId: z.string(),
});

export const ledgerRouter = router({
  // Get all ledger entries for the current user
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const entries = await db
      .select({
        entry: ledgerEntries,
        proof: proofs,
        asset: assets,
      })
      .from(ledgerEntries)
      .leftJoin(proofs, eq(ledgerEntries.proofId, proofs.id))
      .leftJoin(assets, eq(ledgerEntries.assetId, assets.id))
      .where(eq(ledgerEntries.userId, ctx.userId))
      .orderBy(desc(ledgerEntries.timestamp));
    return entries;
  }),

  // Get ledger entries by asset ID
  getByAssetId: protectedProcedure
    .input(z.object({ assetId: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      const entries = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.assetId, input.assetId), eq(ledgerEntries.userId, ctx.userId)))
        .orderBy(desc(ledgerEntries.timestamp));
      return entries;
    }),

  // Create a new ledger entry (append-only)
  create: protectedProcedure
    .input(createLedgerEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify proof belongs to user
      const proofCheck = await db
        .select()
        .from(proofs)
        .where(and(eq(proofs.id, input.proofId), eq(proofs.userId, ctx.userId)))
        .limit(1);
      
      if (!proofCheck.length) {
        throw new Error("Proof not found or does not belong to user");
      }

      // Verify asset belongs to user
      const assetCheck = await db
        .select()
        .from(assets)
        .where(and(eq(assets.id, input.assetId), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!assetCheck.length) {
        throw new Error("Asset not found or does not belong to user");
      }

      const [newEntry] = await db.insert(ledgerEntries).values({
        ...input,
        userId: ctx.userId,
        timestamp: input.timestamp || new Date(),
      }).returning();
      
      return newEntry;
    }),

  // Get latest entry per asset (for current valuations)
  getLatestByAssets: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    
    // Get all assets for user
    const userAssets = await db.select().from(assets).where(eq(assets.userId, ctx.userId));
    
    const latestEntries = [];
    for (const asset of userAssets) {
      const [latest] = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.assetId, asset.id), eq(ledgerEntries.userId, ctx.userId)))
        .orderBy(desc(ledgerEntries.timestamp))
        .limit(1);
      
      if (latest) {
        latestEntries.push({ ...latest, asset });
      }
    }
    
    return latestEntries;
  }),

  // Calculate net worth (sum of all latest base currency values)
  getNetWorth: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const latestEntries = await ledgerRouter.getLatestByAssets({ ctx });
    
    const netWorth = latestEntries.reduce((sum, entry) => sum + entry.baseCurrencyValue, 0);
    return { netWorth, entries: latestEntries };
  }),
});
