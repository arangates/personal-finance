import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { assets, ledgerEntries } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createAssetSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  currency: z.string().default("EUR"),
  updateType: z.enum(["manual", "auto"]),
  metadata: z.record(z.unknown()).optional(),
});

const updateAssetSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  currency: z.string().optional(),
  updateType: z.enum(["manual", "auto"]).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const assetsRouter = router({
  // Get all assets for the current user
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userAssets = await db.select().from(assets).where(eq(assets.userId, ctx.userId));
    return userAssets;
  }),

  // Get a single asset by ID
  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      const asset = await db
        .select()
        .from(assets)
        .where(and(eq(assets.id, input.id), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!asset.length) {
        throw new Error("Asset not found");
      }
      return asset[0];
    }),

  // Create a new asset
  create: protectedProcedure
    .input(createAssetSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const [newAsset] = await db.insert(assets).values({
        ...input,
        userId: ctx.userId,
      }).returning();
      return newAsset;
    }),

  // Update an existing asset
  update: protectedProcedure
    .input(updateAssetSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const { id, ...updates } = input;
      
      const [updatedAsset] = await db
        .update(assets)
        .set(updates)
        .where(and(eq(assets.id, id), eq(assets.userId, ctx.userId)))
        .returning();
      
      if (!updatedAsset) {
        throw new Error("Asset not found");
      }
      return updatedAsset;
    }),

  // Delete an asset (cascades to ledger entries and holdings)
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const deleted = await db
        .delete(assets)
        .where(and(eq(assets.id, input.id), eq(assets.userId, ctx.userId)))
        .returning();
      
      if (!deleted.length) {
        throw new Error("Asset not found");
      }
      return { success: true };
    }),

  // Get ledger entries for an asset
  getLedgerEntries: protectedProcedure
    .input(z.object({ assetId: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      const entries = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.assetId, input.assetId), eq(ledgerEntries.userId, ctx.userId)))
        .orderBy(ledgerEntries.timestamp);
      return entries;
    }),
});
