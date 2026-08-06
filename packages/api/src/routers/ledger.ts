import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { ledgerEntries, proofs, assets } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createLedgerEntrySchema = z.object({
  assetId: z.string(),
  timestamp: z.date().optional(),
  nativeValue: z.number().positive(),
  proofId: z.string(),
});

export const ledgerRouter = router({
  getByAsset: protectedProcedure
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

  create: protectedProcedure
    .input(createLedgerEntrySchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      const proofCheck = await db
        .select()
        .from(proofs)
        .where(and(eq(proofs.id, input.proofId), eq(proofs.userId, ctx.userId)))
        .limit(1);
      
      if (!proofCheck.length) {
        throw new Error("Proof not found or does not belong to user");
      }

      const assetCheck = await db
        .select()
        .from(assets)
        .where(and(eq(assets.id, input.assetId), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!assetCheck.length) {
        throw new Error("Asset not found or does not belong to user");
      }

      const asset = assetCheck[0];
      const baseCurrencyValue = input.nativeValue;

      const [newEntry] = await db.insert(ledgerEntries).values({
        assetId: input.assetId,
        userId: ctx.userId,
        timestamp: input.timestamp || new Date(),
        nativeValue: input.nativeValue,
        baseCurrencyValue,
        exchangeRateUsed: 1,
        proofId: input.proofId,
      }).returning();
      
      return newEntry;
    }),
});
