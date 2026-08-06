import { z } from "zod";
import { eq, and } from "drizzle-orm";
import { createDb } from "@personal-finance/db";
import { proofs } from "@personal-finance/db/schema";
import { protectedProcedure, router } from "../index";

const uploadProofSchema = z.object({
  file: z.instanceof(File),
  source: z.string(),
});

export const proofsRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = createDb();
    const userProofs = await db.select().from(proofs).where(eq(proofs.userId, ctx.userId));
    return userProofs;
  }),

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

  upload: protectedProcedure
    .input(z.object({
      file: z.instanceof(Blob),
      source: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      const db = createDb();
      
      const timestamp = Date.now();
      const fileName = `${timestamp}-${Math.random().toString(36).substring(7)}`;
      const extension = input.file.type.split('/')[1] || 'bin';
      const storageUrl = `users/${ctx.userId}/proofs/${fileName}.${extension}`;
      
      const [newProof] = await db.insert(proofs).values({
        userId: ctx.userId,
        storageUrl,
        fileType: input.file.type,
        source: input.source,
        uploadedAt: new Date(),
      }).returning();
      
      return newProof;
    }),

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
