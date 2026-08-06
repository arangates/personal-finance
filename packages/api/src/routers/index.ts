import { router } from "../index";
import { assetsRouter } from "./assets";
import { ledgerRouter } from "./ledger";
import { proofsRouter } from "./proofs";
import { holdingsRouter } from "./holdings";
import { fixedDepositsRouter } from "./fixed-deposits";

export const appRouter = router({
  healthCheck: publicProcedure.query(() => {
    return "OK";
  }),
  privateData: protectedProcedure.query(({ ctx }) => {
    return {
      message: "This is private",
      user: ctx.session.user,
    };
  }),
  assets: assetsRouter,
  ledger: ledgerRouter,
  proofs: proofsRouter,
  holdings: holdingsRouter,
  fixedDeposits: fixedDepositsRouter,
});
export type AppRouter = typeof appRouter;
