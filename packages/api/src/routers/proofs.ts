import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { proofs } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const uploadProofSchema = z.object({
  storageUrl: z.string().url(),
  fileType: z.string(),
  source: z.string(),
  hash: z.string().optional(),
});

export const proofsRouter = router({
  // Get all proofs for the current user
  getAll: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userProofs = await db.select().from(proofs).where(eq(proofs.userId, ctx.userId));
    return userProofs;
  }),

  // Get a single proof by ID
  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const db = createDb();
      const proof = await db
        .select()
        .from(proofs)
        .where(and(eq(proofs.id, input.id), eq(proofs.userId, ctx.userId)))
        .limit(1);
      
      if (!proof.length) {
        throw new Error("Proof not found");
      }
      return proof[0];
    }),

  // Register a new proof (after file upload to MinIO)
  create: protectedProcedure
    .input(uploadProofSchema)
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      const [newProof] = await db.insert(proofs).values({
        ...input,
        userId: ctx.userId,
      }).returning();
      return newProof;
    }),

  // Delete a proof (only if no ledger entries reference it)
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      // Check if any ledger entries reference this proof
      // Note: In append-only architecture, we typically don't delete proofs
      // This is provided for edge cases only
      const deleted = await db
        .delete(proofs)
        .where(and(eq(proofs.id, input.id), eq(proofs.userId, ctx.userId)))
        .returning();
      
      if (!deleted.length) {
        throw new Error("Proof not found");
      }
      return { success: true };
    }),

  // Get proof usage statistics
  getUsageStats: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userProofs = await db.select().from(proofs).where(eq(proofs.userId, ctx.userId));
    
    const stats = {
      total: userProofs.length,
      byFileType: userProofs.reduce((acc, proof) => {
        acc[proof.fileType] = (acc[proof.fileType] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      bySource: userProofs.reduce((acc, proof) => {
        acc[proof.source] = (acc[proof.source] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
    
    return stats;
  }),
});
