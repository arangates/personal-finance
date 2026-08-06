import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { assets, ledgerEntries } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createAssetSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  currency: z.string().default("EUR"),
  updateType: z.enum(["MANUAL", "CSV_IMPORT", "PDF_IMPORT", "API_SYNC"]),
  metadata: z.record(z.unknown()).optional(),
});

const updateAssetSchema = z.object({
  id: z.string(),
  name: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  currency: z.string().optional(),
  updateType: z.enum(["MANUAL", "CSV_IMPORT", "PDF_IMPORT", "API_SYNC"]).optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const assetsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userAssets = await db.select().from(assets).where(eq(assets.userId, ctx.userId));
    
    const enrichedAssets = await Promise.all(
      userAssets.map(async (asset) => {
        const latestEntry = await db
          .select()
          .from(ledgerEntries)
          .where(and(eq(ledgerEntries.assetId, asset.id), eq(ledgerEntries.userId, ctx.userId)))
          .orderBy(desc(ledgerEntries.timestamp))
          .limit(1);
        
        const hasProof = latestEntry.length > 0 && latestEntry[0].proofId !== null;
        
        return {
          ...asset,
          currentValue: latestEntry.length > 0 ? latestEntry[0].nativeValue : 0,
          hasProof,
        };
      })
    );
    
    return enrichedAssets;
  }),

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

  getNetWorth: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userAssets = await db.select().from(assets).where(eq(assets.userId, ctx.userId));
    
    let total = 0;
    let cash = 0;
    let investments = 0;
    let realEstate = 0;
    
    for (const asset of userAssets) {
      const latestEntry = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.assetId, asset.id), eq(ledgerEntries.userId, ctx.userId)))
        .orderBy(desc(ledgerEntries.timestamp))
        .limit(1);
      
      const value = latestEntry.length > 0 ? latestEntry[0].baseCurrencyValue : 0;
      total += value;
      
      if (asset.category === "CASH") {
        cash += value;
      } else if (["EQUITY", "MUTUAL_FUND", "GOLD", "SILVER"].includes(asset.category)) {
        investments += value;
      } else if (asset.category === "REAL_ESTATE") {
        realEstate += value;
      }
    }
    
    return { total, cash, investments, realEstate };
  }),

  getAllocation: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userAssets = await db.select().from(assets).where(eq(assets.userId, ctx.userId));
    
    const categoryValues: Record<string, number> = {};
    
    for (const asset of userAssets) {
      const latestEntry = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.assetId, asset.id), eq(ledgerEntries.userId, ctx.userId)))
        .orderBy(desc(ledgerEntries.timestamp))
        .limit(1);
      
      const value = latestEntry.length > 0 ? latestEntry[0].baseCurrencyValue : 0;
      categoryValues[asset.category] = (categoryValues[asset.category] || 0) + value;
    }
    
    const total = Object.values(categoryValues).reduce((sum, val) => sum + val, 0);
    
    return Object.entries(categoryValues).map(([category, value]) => ({
      category,
      value,
      percentage: total > 0 ? ((value / total) * 100).toFixed(2) : "0",
    }));
  }),
});
