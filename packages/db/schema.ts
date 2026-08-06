import { pgTable, text, timestamp, doublePrecision, jsonb } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  baseCurrency: text("base_currency").default("EUR").notNull(), 
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const assets = pgTable("assets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(), 
  category: text("category").notNull(), 
  currency: text("currency").notNull(), 
  updateType: text("update_type").notNull(), 
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const fixedDeposits = pgTable("fixed_deposits", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assetId: text("asset_id").notNull().references(() => assets.id, { onDelete: "cascade" }),
  bankName: text("bank_name").notNull(),
  accountNumber: text("account_number").notNull(),
  depositType: text("deposit_type").notNull(), 
  principalAmount: doublePrecision("principal_amount").notNull(),
  interestRate: doublePrecision("interest_rate").notNull(), 
  startDate: timestamp("start_date").notNull(),
  maturityDate: timestamp("maturity_date").notNull(),
  status: text("status").default("ACTIVE").notNull(), 
});

export const proofs = pgTable("proofs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  storageUrl: text("storage_url").notNull(), 
  fileType: text("file_type").notNull(), 
  source: text("source").notNull(), 
  hash: text("hash"), 
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

export const ledgerEntries = pgTable("ledger_entries", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  assetId: text("asset_id").notNull().references(() => assets.id, { onDelete: "cascade" }),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  nativeValue: doublePrecision("native_value").notNull(), 
  baseCurrencyValue: doublePrecision("base_currency_value").notNull(), 
  exchangeRateUsed: doublePrecision("exchange_rate_used").notNull(), 
  proofId: text("proof_id").notNull().references(() => proofs.id),
});

export const holdings = pgTable("holdings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  ledgerEntryId: text("ledger_entry_id").notNull().references(() => ledgerEntries.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(), 
  quantity: doublePrecision("quantity").notNull(),
  averagePrice: doublePrecision("average_price").notNull(),
  currentPrice: doublePrecision("current_price").notNull(),
  subCategory: text("sub_category"), 
  amc: text("amc"), 
});
