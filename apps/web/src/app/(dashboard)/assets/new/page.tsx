"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/utils/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@personal-finance/ui/card";
import { Button } from "@personal-finance/ui/button";
import { Input } from "@personal-finance/ui/input";
import { Label } from "@personal-finance/ui/label";
import { toast } from "sonner";
import Link from "next/link";

const CATEGORIES = [
  { value: "EQUITY", label: "Equity / Stocks" },
  { value: "MUTUAL_FUND", label: "Mutual Funds" },
  { value: "FIXED_DEPOSIT", label: "Fixed Deposits" },
  { value: "REAL_ESTATE", label: "Real Estate" },
  { value: "GOLD", label: "Gold" },
  { value: "SILVER", label: "Silver" },
  { value: "CASH", label: "Cash" },
  { value: "OTHER", label: "Other" },
] as const;

const UPDATE_TYPES = [
  { value: "MANUAL", label: "Manual Entry" },
  { value: "CSV_IMPORT", label: "CSV Import" },
  { value: "PDF_IMPORT", label: "PDF Import" },
  { value: "API_SYNC", label: "API Sync" },
] as const;

export default function NewAssetPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const createAsset = trpc.assets.create.useMutation({
    onSuccess: () => {
      toast.success("Asset created successfully");
      router.push("/dashboard");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create asset");
      setIsSubmitting(false);
    },
  });

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    createAsset.mutate({
      name: formData.get("name") as string,
      category: formData.get("category") as string,
      currency: formData.get("currency") as string || "EUR",
      updateType: formData.get("updateType") as string,
    });
  }

  return (
    <div className="container mx-auto max-w-2xl px-4 py-6">
      <div className="mb-6">
        <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
          ← Back to Dashboard
        </Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Add New Asset</h1>
        <p className="text-muted-foreground">Register a new asset to track in your portfolio</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit}>
          <CardHeader>
            <CardTitle>Asset Details</CardTitle>
            <CardDescription>
              Provide basic information about the asset you want to track
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Asset Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="e.g., Zerodha Equity Portfolio, HDFC Fixed Deposit"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                name="category"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                required
              >
                <option value="">Select a category</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <select
                  id="currency"
                  name="currency"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  defaultValue="EUR"
                >
                  <option value="EUR">EUR - Euro</option>
                  <option value="USD">USD - US Dollar</option>
                  <option value="INR">INR - Indian Rupee</option>
                  <option value="GBP">GBP - British Pound</option>
                  <option value="CHF">CHF - Swiss Franc</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="updateType">Update Method</Label>
                <select
                  id="updateType"
                  name="updateType"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  required
                >
                  <option value="">Select update method</option>
                  {UPDATE_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 flex gap-4">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create Asset"}
              </Button>
              <Button type="button" variant="outline" onClick={() => router.back()}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </form>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>What happens next?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>1. After creating the asset, you'll be able to add valuation entries with proof documents.</p>
          <p>2. Each entry must include a proof artifact (PDF, CSV, screenshot, or API log).</p>
          <p>3. The system maintains an append-only ledger - values are never overwritten.</p>
        </CardContent>
      </Card>
    </div>
  );
}
