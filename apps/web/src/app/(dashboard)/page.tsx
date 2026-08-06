"use client";

import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/utils/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@personal-finance/ui/card";
import { Button } from "@personal-finance/ui/button";
import { Skeleton } from "@personal-finance/ui/skeleton";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const { data: netWorth, isLoading: netWorthLoading } = useQuery(
    trpc.assets.getNetWorth.queryOptions()
  );
  
  const { data: assets, isLoading: assetsLoading } = useQuery(
    trpc.assets.list.queryOptions()
  );
  
  const { data: allocation, isLoading: allocationLoading } = useQuery(
    trpc.assets.getAllocation.queryOptions()
  );

  return (
    <div className="container mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your wealth portfolio</p>
        </div>
        <Button asChild>
          <Link href="/dashboard/assets/new">Add Asset</Link>
        </Button>
      </div>

      {/* Net Worth Summary */}
      <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Net Worth</CardTitle>
          </CardHeader>
          <CardContent>
            {netWorthLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(netWorth?.total ?? 0)}</div>
            )}
            <p className="text-xs text-muted-foreground">
              {assets?.length ?? 0} assets tracked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cash & Equivalents</CardTitle>
          </CardHeader>
          <CardContent>
            {netWorthLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(netWorth?.cash ?? 0)}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Investments</CardTitle>
          </CardHeader>
          <CardContent>
            {netWorthLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(netWorth?.investments ?? 0)}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Real Estate</CardTitle>
          </CardHeader>
          <CardContent>
            {netWorthLoading ? (
              <Skeleton className="h-8 w-32" />
            ) : (
              <div className="text-2xl font-bold">{formatCurrency(netWorth?.realEstate ?? 0)}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
        {/* Asset Allocation Chart */}
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Asset Allocation</CardTitle>
            <CardDescription>Distribution across asset categories</CardDescription>
          </CardHeader>
          <CardContent>
            {allocationLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : allocation && allocation.length > 0 ? (
              <div className="space-y-4">
                {allocation.map((item) => (
                  <div key={item.category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div 
                        className="h-3 w-3 rounded-full" 
                        style={{ backgroundColor: getCategoryColor(item.category) }}
                      />
                      <span className="text-sm font-medium">{item.category}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{formatCurrency(item.value)}</div>
                      <div className="text-xs text-muted-foreground">{item.percentage}%</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No assets to display</p>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity / Quick Stats */}
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
            <CardDescription>Portfolio summary</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {netWorthLoading ? (
              <>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Base Currency</span>
                  <span className="text-sm font-medium">EUR</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Last Updated</span>
                  <span className="text-sm font-medium">
                    {new Date().toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Assets with Proof</span>
                  <span className="text-sm font-medium">
                    {assets?.filter(a => a.hasProof).length ?? 0} / {assets?.length ?? 0}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assets List */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Your Assets</CardTitle>
          <CardDescription>All tracked assets in your portfolio</CardDescription>
        </CardHeader>
        <CardContent>
          {assetsLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : assets && assets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">Name</th>
                    <th className="py-3 text-left text-sm font-medium text-muted-foreground">Category</th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">Value</th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">Currency</th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">Proof</th>
                    <th className="py-3 text-right text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((asset) => (
                    <tr key={asset.id} className="border-b last:border-0">
                      <td className="py-3">
                        <Link 
                          href={`/dashboard/assets/${asset.id}`}
                          className="font-medium hover:underline"
                        >
                          {asset.name}
                        </Link>
                      </td>
                      <td className="py-3 text-sm text-muted-foreground">{asset.category}</td>
                      <td className="py-3 text-right font-medium">
                        {formatCurrency(asset.currentValue)}
                      </td>
                      <td className="py-3 text-right text-sm">{asset.currency}</td>
                      <td className="py-3 text-right">
                        {asset.hasProof ? (
                          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                            ✓ Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                            ! Missing
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <Link href={`/dashboard/assets/${asset.id}`}>
                          <Button variant="ghost" size="sm">View</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No assets yet</p>
              <Button asChild>
                <Link href="/dashboard/assets/new">Add Your First Asset</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function getCategoryColor(category: string): string {
  const colors: Record<string, string> = {
    EQUITY: "#3B82F6",
    MUTUAL_FUND: "#10B981",
    FIXED_DEPOSIT: "#F59E0B",
    REAL_ESTATE: "#8B5CF6",
    GOLD: "#EAB308",
    SILVER: "#94A3B8",
    CASH: "#06B6D4",
    OTHER: "#64748B",
  };
  return colors[category] || "#64748B";
}
