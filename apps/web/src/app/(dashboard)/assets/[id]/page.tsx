"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { trpc } from "@/utils/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@personal-finance/ui/card";
import { Button } from "@personal-finance/ui/button";
import { Input } from "@personal-finance/ui/input";
import { Label } from "@personal-finance/ui/label";
import { Skeleton } from "@personal-finance/ui/skeleton";
import { toast } from "sonner";
import Link from "next/link";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { useState, useRef } from "react";

export default function AssetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const assetId = params.id as string;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const { data: asset, isLoading: assetLoading } = useQuery(
    trpc.assets.getById.queryOptions({ id: assetId })
  );

  const { data: ledgerEntries, isLoading: entriesLoading, refetch } = useQuery(
    trpc.ledger.getByAsset.queryOptions({ assetId })
  );

  const updateValuation = trpc.ledger.create.useMutation({
    onSuccess: () => {
      toast.success("Valuation updated successfully");
      refetch();
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSelectedFile(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update valuation");
    },
  });

  const uploadProof = trpc.proofs.upload.useMutation({
    onSuccess: (data) => {
      return data;
    },
  });

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    const formData = new FormData(e.currentTarget);
    const nativeValue = parseFloat(formData.get("nativeValue") as string);
    const proofFile = selectedFile;

    if (!proofFile) {
      toast.error("Please attach a proof document");
      return;
    }

    // First upload the proof
    const uploadPromise = uploadProof.mutateAsync({
      file: proofFile,
      source: "MANUAL_UPLOAD",
    });

    uploadPromise.then((proof) => {
      updateValuation.mutate({
        assetId,
        nativeValue,
        proofId: proof.id,
      });
    }).catch((err) => {
      toast.error("Failed to upload proof");
    });
  }

  if (assetLoading) {
    return (
      <div className="container mx-auto max-w-7xl px-4 py-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <Skeleton className="h-64 w-full mb-6" />
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="container mx-auto max-w-7xl px-4 py-6">
        <p>Asset not found</p>
        <Button asChild className="mt-4">
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
            ← Back to Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{asset.name}</h1>
          <p className="text-muted-foreground">
            {asset.category} • {asset.currency}
          </p>
        </div>
        <Button variant="outline" onClick={() => router.push(`/dashboard/assets/${assetId}/edit`)}>
          Edit Asset
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Current Value Card */}
        <Card>
          <CardHeader>
            <CardTitle>Current Value</CardTitle>
            <CardDescription>Latest recorded valuation</CardDescription>
          </CardHeader>
          <CardContent>
            {ledgerEntries && ledgerEntries.length > 0 ? (
              <div>
                <div className="text-3xl font-bold">
                  {formatCurrency(ledgerEntries[0].nativeValue, asset.currency)}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Updated {formatDateTime(ledgerEntries[0].timestamp)}
                </p>
              </div>
            ) : (
              <p className="text-muted-foreground">No valuations recorded yet</p>
            )}
          </CardContent>
        </Card>

        {/* Asset Info Card */}
        <Card>
          <CardHeader>
            <CardTitle>Asset Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Category</span>
              <span className="font-medium">{asset.category}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Currency</span>
              <span className="font-medium">{asset.currency}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Update Method</span>
              <span className="font-medium">{asset.updateType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Created</span>
              <span className="font-medium">{formatDateTime(asset.createdAt)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Add Valuation Form */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Add Valuation Update</CardTitle>
          <CardDescription>
            Record a new valuation with supporting proof document (required)
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nativeValue">
                Value in {asset.currency}
              </Label>
              <Input
                id="nativeValue"
                name="nativeValue"
                type="number"
                step="0.01"
                placeholder="0.00"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="proof">Proof Document</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <input
                  ref={fileInputRef}
                  id="proof"
                  type="file"
                  accept=".pdf,.csv,.png,.jpg,.jpeg,.json"
                  onChange={handleFileSelect}
                  className="hidden"
                  required
                />
                <Label htmlFor="proof" className="cursor-pointer">
                  <div className="space-y-2">
                    <svg
                      className="mx-auto h-12 w-12 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                      />
                    </svg>
                    <div className="text-sm text-muted-foreground">
                      {selectedFile ? (
                        <span className="text-green-600 font-medium">
                          Selected: {selectedFile.name}
                        </span>
                      ) : (
                        <>
                          <span className="font-medium text-primary">
                            Click to upload
                          </span>{" "}
                          or drag and drop
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      PDF, CSV, PNG, JPG, or JSON (max 10MB)
                    </p>
                  </div>
                </Label>
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={updateValuation.isPending || !selectedFile}
            >
              {updateValuation.isPending ? "Saving..." : "Record Valuation"}
            </Button>
          </CardContent>
        </form>
      </Card>

      {/* Ledger History */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Valuation History</CardTitle>
          <CardDescription>Append-only ledger of all value changes</CardDescription>
        </CardHeader>
        <CardContent>
          {entriesLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : ledgerEntries && ledgerEntries.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">Date</th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">
                      Value ({asset.currency})
                    </th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">
                      Change
                    </th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">
                      Proof
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerEntries.map((entry, index) => {
                    const prevEntry = ledgerEntries[index + 1];
                    const change = prevEntry 
                      ? entry.nativeValue - prevEntry.nativeValue 
                      : 0;
                    const changePercent = prevEntry 
                      ? ((entry.nativeValue - prevEntry.nativeValue) / prevEntry.nativeValue) * 100
                      : 0;

                    return (
                      <tr key={entry.id} className="border-b last:border-0">
                        <td className="py-3 text-sm">
                          {formatDateTime(entry.timestamp)}
                        </td>
                        <td className="py-3 text-right font-medium">
                          {formatCurrency(entry.nativeValue, asset.currency)}
                        </td>
                        <td className={`py-3 text-right text-sm ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {prevEntry ? (
                            <>
                              {change >= 0 ? '+' : ''}{formatCurrency(change, asset.currency)}
                              <span className="ml-1">
                                ({changePercent >= 0 ? '+' : ''}{changePercent.toFixed(2)}%)
                              </span>
                            </>
                          ) : (
                            <span className="text-muted-foreground">Initial</span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {entry.proofId ? (
                            <Button variant="ghost" size="sm" asChild>
                              <Link href={`/dashboard/proof-vault?proof=${entry.proofId}`}>
                                View Proof
                              </Link>
                            </Button>
                          ) : (
                            <span className="text-muted-foreground text-sm">No proof</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center text-muted-foreground py-8">
              No valuation history yet. Add your first entry above.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
