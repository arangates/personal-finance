"use client";

import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@personal-finance/ui/card";
import { Button } from "@personal-finance/ui/button";
import { Skeleton } from "@personal-finance/ui/skeleton";
import Link from "next/link";
import { formatDateTime } from "@/lib/utils";

export default function ProofVaultPage() {
  const { data: proofs, isLoading } = useQuery(
    trpc.proofs.list.queryOptions()
  );

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Proof Vault</h1>
        <p className="text-muted-foreground">
          All uploaded proof documents and artifacts
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Document Library</CardTitle>
          <CardDescription>
            Browse all proof artifacts linked to ledger entries
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : proofs && proofs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">
                      Document Name
                    </th>
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">
                      Type
                    </th>
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">
                      Source
                    </th>
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">
                      Uploaded
                    </th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {proofs.map((proof) => (
                    <tr key={proof.id} className="border-b last:border-0">
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                            {proof.fileType.includes('pdf') ? (
                              <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                              </svg>
                            ) : proof.fileType.includes('csv') || proof.fileType.includes('json') ? (
                              <svg className="h-5 w-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                              </svg>
                            ) : (
                              <svg className="h-5 w-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                              </svg>
                            )}
                          </div>
                          <div>
                            <div className="font-medium">
                              {proof.storageUrl.split('/').pop()}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              ID: {proof.id.slice(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 text-sm">
                        <span className="inline-flex items-center rounded-md bg-muted px-2 py-1 text-xs font-medium">
                          {proof.fileType.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {proof.source}
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">
                        {formatDateTime(proof.uploadedAt)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={proof.storageUrl} target="_blank">
                              View
                            </Link>
                          </Button>
                          <Button variant="ghost" size="sm">
                            Download
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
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
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium">No proofs yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Upload proof documents when adding valuation entries to your assets.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>About Proof Grounding</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>
            Every financial entry in the system must be backed by an unalterable proof artifact.
            This ensures complete auditability and trust in your wealth tracking data.
          </p>
          <p>
            Accepted formats include bank statement PDFs, trading platform CSVs, screenshots,
            and raw API JSON logs. All documents are stored securely with user isolation.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
