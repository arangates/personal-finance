import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { holdings, ledgerEntries } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createHoldingSchema = z.object({
  ledgerEntryId: z.string(),
  symbol: z.string(),
  quantity: z.number().positive(),
  averagePrice: z.number().positive(),
  currentPrice: z.number().positive(),
  subCategory: z.string().optional(),
  amc: z.string().optional(),
});

const updateHoldingSchema = z.object({
  id: z.string(),
  quantity: z.number().positive().optional(),
  averagePrice: z.number().positive().optional(),
  currentPrice: z.number().positive().optional(),
  subCategory: z.string().optional(),
  amc: z.string().optional(),
});

export const holdingsRouter = router({
  // Get all holdings for the current user (via ledger entries)
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userHoldings = await db
      .select({
        holding: holdings,
        ledgerEntry: ledgerEntries,
      })
      .from(holdings)
      .innerJoin(ledgerEntries, eq(holdings.ledgerEntryId, ledgerEntries.id))
      .where(eq(ledgerEntries.userId, ctx.userId));
    
    return userHoldings;
  }),

  // Get holdings by ledger entry ID
  getByLedgerEntryId: protectedProcedure
    .input(z.object({ ledgerEntryId: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify ledger entry belongs to user
      const ledgerCheck = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.id, input.ledgerEntryId), eq(ledgerEntries.userId, ctx.userId)))
        .limit(1);
      
      if (!ledgerCheck.length) {
        throw new Error("Ledger entry not found");
      }

      const userHoldings = await db
        .select()
        .from(holdings)
        .where(eq(holdings.ledgerEntryId, input.ledgerEntryId));
      
      return userHoldings;
    }),

  // Create a new holding (must be linked to a ledger entry)
  create: protectedProcedure
    .input(createHoldingSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify ledger entry belongs to user
      const ledgerCheck = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.id, input.ledgerEntryId), eq(ledgerEntries.userId, ctx.userId)))
        .limit(1);
      
      if (!ledgerCheck.length) {
        throw new Error("Ledger entry not found or does not belong to user");
      }

      const [newHolding] = await db.insert(holdings).values(input).returning();
      return newHolding;
    }),

  // Create multiple holdings at once (for bulk imports)
  createMany: protectedProcedure
    .input(z.object({
      ledgerEntryId: z.string(),
      holdings: z.array(z.object({
        symbol: z.string(),
        quantity: z.number().positive(),
        averagePrice: z.number().positive(),
        currentPrice: z.number().positive(),
        subCategory: z.string().optional(),
        amc: z.string().optional(),
      })),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify ledger entry belongs to user
      const ledgerCheck = await db
        .select()
        .from(ledgerEntries)
        .where(and(eq(ledgerEntries.id, input.ledgerEntryId), eq(ledgerEntries.userId, ctx.userId)))
        .limit(1);
      
      if (!ledgerCheck.length) {
        throw new Error("Ledger entry not found or does not belong to user");
      }

      const newHoldings = await db
        .insert(holdings)
        .values(input.holdings.map(h => ({ ...h, ledgerEntryId: input.ledgerEntryId })))
        .returning();
      
      return newHoldings;
    }),

  // Update an existing holding
  update: protectedProcedure
    .input(updateHoldingSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const { id, ...updates } = input;
      
      // Verify holding belongs to user via ledger entry
      const holdingCheck = await db
        .select({ holding: holdings, ledgerEntry: ledgerEntries })
        .from(holdings)
        .innerJoin(ledgerEntries, eq(holdings.ledgerEntryId, ledgerEntries.id))
        .where(and(eq(holdings.id, id), eq(ledgerEntries.userId, ctx.userId)))
        .limit(1);
      
      if (!holdingCheck.length) {
        throw new Error("Holding not found");
      }

      const [updatedHolding] = await db
        .update(holdings)
        .set(updates)
        .where(eq(holdings.id, id))
        .returning();
      
      return updatedHolding;
    }),

  // Delete a holding
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify holding belongs to user via ledger entry
      const holdingCheck = await db
        .select({ holding: holdings, ledgerEntry: ledgerEntries })
        .from(holdings)
        .innerJoin(ledgerEntries, eq(holdings.ledgerEntryId, ledgerEntries.id))
        .where(and(eq(holdings.id, input.id), eq(ledgerEntries.userId, ctx.userId)))
        .limit(1);
      
      if (!holdingCheck.length) {
        throw new Error("Holding not found");
      }

      await db.delete(holdings).where(eq(holdings.id, input.id));
      return { success: true };
    }),
});
