import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { fixedDeposits, assets } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const createFixedDepositSchema = z.object({
  assetId: z.string(),
  bankName: z.string().min(1),
  accountNumber: z.string().min(1),
  depositType: z.string(),
  principalAmount: z.number().positive(),
  interestRate: z.number().positive(),
  startDate: z.date(),
  maturityDate: z.date(),
  status: z.enum(["ACTIVE", "MATURED", "CLOSED"]).default("ACTIVE"),
});

const updateFixedDepositSchema = z.object({
  id: z.string(),
  bankName: z.string().min(1).optional(),
  accountNumber: z.string().min(1).optional(),
  depositType: z.string().optional(),
  interestRate: z.number().positive().optional(),
  status: z.enum(["ACTIVE", "MATURED", "CLOSED"]).optional(),
});

// Calculate accrued value using compound interest formula
// A = P * (1 + r/n)^(n*t)
function calculateAccruedValue(
  principal: number,
  annualRate: number,
  startDate: Date,
  maturityDate: Date,
  compoundsPerYear: number = 4 // quarterly compounding
): number {
  const now = new Date();
  const start = new Date(startDate);
  const maturity = new Date(maturityDate);
  
  // If past maturity, return full maturity value
  if (now >= maturity) {
    const yearsToMaturity = (maturity.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
    return principal * Math.pow(1 + annualRate / compoundsPerYear, compoundsPerYear * yearsToMaturity);
  }
  
  // Calculate accrued value to date
  const yearsElapsed = (now.getTime() - start.getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  return principal * Math.pow(1 + annualRate / compoundsPerYear, compoundsPerYear * yearsElapsed);
}

export const fixedDepositsRouter = router({
  // Get all fixed deposits for the current user
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userFDs = await db
      .select({
        fixedDeposit: fixedDeposits,
        asset: assets,
      })
      .from(fixedDeposits)
      .innerJoin(assets, eq(fixedDeposits.assetId, assets.id))
      .where(eq(assets.userId, ctx.userId));
    
    // Add calculated accrued values
    return userFDs.map(fd => ({
      ...fd,
      accruedValue: calculateAccruedValue(
        fd.fixedDeposit.principalAmount,
        fd.fixedDeposit.interestRate / 100,
        fd.fixedDeposit.startDate,
        fd.fixedDeposit.maturityDate
      ),
    }));
  }),

  // Get a single fixed deposit by ID
  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      
      const fd = await db
        .select({
          fixedDeposit: fixedDeposits,
          asset: assets,
        })
        .from(fixedDeposits)
        .innerJoin(assets, eq(fixedDeposits.assetId, assets.id))
        .where(and(eq(fixedDeposits.id, input.id), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!fd.length) {
        throw new Error("Fixed deposit not found");
      }
      
      const accruedValue = calculateAccruedValue(
        fd[0].fixedDeposit.principalAmount,
        fd[0].fixedDeposit.interestRate / 100,
        fd[0].fixedDeposit.startDate,
        fd[0].fixedDeposit.maturityDate
      );
      
      return { ...fd[0], accruedValue };
    }),

  // Create a new fixed deposit
  create: protectedProcedure
    .input(createFixedDepositSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify asset belongs to user
      const assetCheck = await db
        .select()
        .from(assets)
        .where(and(eq(assets.id, input.assetId), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!assetCheck.length) {
        throw new Error("Asset not found or does not belong to user");
      }

      const [newFD] = await db.insert(fixedDeposits).values(input).returning();
      return newFD;
    }),

  // Update an existing fixed deposit
  update: protectedProcedure
    .input(updateFixedDepositSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const { id, ...updates } = input;
      
      // Verify FD belongs to user via asset
      const fdCheck = await db
        .select({ fd: fixedDeposits, asset: assets })
        .from(fixedDeposits)
        .innerJoin(assets, eq(fixedDeposits.assetId, assets.id))
        .where(and(eq(fixedDeposits.id, id), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!fdCheck.length) {
        throw new Error("Fixed deposit not found");
      }

      const [updatedFD] = await db
        .update(fixedDeposits)
        .set(updates)
        .where(eq(fixedDeposits.id, id))
        .returning();
      
      return updatedFD;
    }),

  // Delete a fixed deposit
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Verify FD belongs to user via asset
      const fdCheck = await db
        .select({ fd: fixedDeposits, asset: assets })
        .from(fixedDeposits)
        .innerJoin(assets, eq(fixedDeposits.assetId, assets.id))
        .where(and(eq(fixedDeposits.id, input.id), eq(assets.userId, ctx.userId)))
        .limit(1);
      
      if (!fdCheck.length) {
        throw new Error("Fixed deposit not found");
      }

      await db.delete(fixedDeposits).where(eq(fixedDeposits.id, input.id));
      return { success: true };
    }),

  // Get upcoming maturities (within next 90 days)
  getUpcomingMaturities: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const ninetyDaysFromNow = new Date();
    ninetyDaysFromNow.setDate(ninetyDaysFromNow.getDate() + 90);
    
    const upcomingFDs = await db
      .select({
        fixedDeposit: fixedDeposits,
        asset: assets,
      })
      .from(fixedDeposits)
      .innerJoin(assets, eq(fixedDeposits.assetId, assets.id))
      .where(
        and(
          eq(assets.userId, ctx.userId),
          eq(fixedDeposits.status, "ACTIVE"),
          and(
            and(
              eq(fixedDeposits.status, "ACTIVE"),
              // Note: Drizzle doesn't have direct date comparison, so we filter in memory
            )
          )
        )
      );
    
    // Filter for upcoming maturities in memory
    const now = new Date();
    const filtered = upcomingFDs.filter(fd => {
      const maturityDate = new Date(fd.fixedDeposit.maturityDate);
      return maturityDate >= now && maturityDate <= ninetyDaysFromNow;
    });
    
    return filtered.map(fd => ({
      ...fd,
      accruedValue: calculateAccruedValue(
        fd.fixedDeposit.principalAmount,
        fd.fixedDeposit.interestRate / 100,
        fd.fixedDeposit.startDate,
        fd.fixedDeposit.maturityDate
      ),
      daysToMaturity: Math.ceil(
        (new Date(fd.fixedDeposit.maturityDate).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)
      ),
    }));
  }),
});
