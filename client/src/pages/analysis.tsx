import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, ScatterChart, Scatter } from "recharts";
import { TrendingUp, TrendingDown, Minus, Download, Info } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import type { Experiment, ExperimentResult, ComparisonData } from "@shared/schema";

export default function Analysis() {
  const { toast } = useToast();
  const [selectedEnhancement, setSelectedEnhancement] = useState<string>("all");
  
  // Fetch all experiments for selection
  const { data: allExperiments } = useQuery<(Experiment & { result?: ExperimentResult })[]>({
    queryKey: ["/api/analysis/experiments"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  // Fetch all comparisons (baseline vs each enhanced)
  const { data: comparisons, isLoading } = useQuery<(ComparisonData & { 
    baselineExperiment: Experiment;
    enhancedExperiment: Experiment;
  })[]>({
    queryKey: ["/api/analysis/comparisons"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  const { data: statisticalResults } = useQuery<any[]>({
    queryKey: ["/api/analysis/statistical"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  const handleExportAnalyses = (format: 'csv' | 'json') => {
    window.open(`/api/export/analyses?format=${format}`, '_blank');
    toast({
      title: "Export Started",
      description: `Downloading statistical analyses as ${format.toUpperCase()}`,
    });
  };

  const getTrendIcon = (value: number) => {
    if (value > 5) return <TrendingUp className="h-4 w-4 text-chart-3" />;
    if (value < -5) return <TrendingDown className="h-4 w-4 text-destructive" />;
    return <Minus className="h-4 w-4 text-muted-foreground" />;
  };

  const getSignificanceBadge = (pValue: number) => {
    if (pValue < 0.001) return <Badge className="text-xs">p &lt; 0.001 ***</Badge>;
    if (pValue < 0.01) return <Badge className="text-xs">p &lt; 0.01 **</Badge>;
    if (pValue < 0.05) return <Badge className="text-xs">p &lt; 0.05 *</Badge>;
    return <Badge variant="outline" className="text-xs">Not Significant</Badge>;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Performance Analysis</h1>
        <p className="text-muted-foreground">Loading analysis data...</p>
      </div>
    );
  }

  // Get ALL unique enhanced experiment IDs (no deduplication by strategy)
  const uniqueEnhancedExperimentIds = Array.from(
    new Set(comparisons?.map(c => c.enhancedExperiment.id) || [])
  );

  // Get all enhanced experiments in order
  const allEnhancedExperiments = uniqueEnhancedExperimentIds
    .map(id => comparisons?.find(c => c.enhancedExperiment.id === id)?.enhancedExperiment)
    .filter(Boolean) as Experiment[];

  // Filter comparisons by selected enhanced experiment ID
  const filteredComparisons = comparisons?.filter(c => {
    const matchesEnhancement = selectedEnhancement === "all" || c.enhancedExperiment.id === selectedEnhancement;
    return matchesEnhancement;
  });

  // Auto-select first enhanced experiment if "all" is selected
  const preDisplayComparisons = selectedEnhancement === "all" && filteredComparisons && filteredComparisons.length > 0
    ? filteredComparisons.filter(c => c.enhancedExperiment.id === allEnhancedExperiments[0]?.id)
    : filteredComparisons;

  // Show ALL enhanced experiments (no deduplication for enhanced, baseline deduplication happens in backend)
  const displayComparisons = preDisplayComparisons;

  const performanceData = displayComparisons?.map(c => ({
    provider: c.provider.replace(" Serverless v2", "").replace(" DB", ""),
    baselineThroughput: c.baseline.avgThroughput,
    enhancedThroughput: c.enhanced.avgThroughput,
    baselineLatency: c.baseline.avgLatency,
    enhancedLatency: c.enhanced.avgLatency,
  })) || [];

  const costPerformanceData = displayComparisons?.flatMap(c => [
    {
      provider: c.provider,
      type: 'Baseline',
      cost: c.baseline.totalCost,
      throughput: c.baseline.avgThroughput,
    },
    {
      provider: c.provider,
      type: 'Enhanced',
      cost: c.enhanced.totalCost,
      throughput: c.enhanced.avgThroughput,
    }
  ]) || [];

  const getEnhancementLabel = (strategy: string) => {
    const labels: Record<string, string> = {
      "baseline": "Baseline (No Enhancements)",
      "connection-pooling": "Connection Pooling",
      "request-batching": "Request Batching",
      "pre-warming": "Pre-warming",
    };
    
    // Handle comma-separated strategies (e.g., "connection-pooling,request-batching")
    if (strategy.includes(",")) {
      const strategies = strategy.split(",");
      return strategies.map(s => labels[s.trim()] || s).join(" + ");
    }
    
    return labels[strategy] || strategy;
  };

  if (!comparisons || comparisons.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Performance Analysis
          </h1>
          <p className="text-muted-foreground mt-2">
            Statistical comparison of baseline vs. enhanced configurations
          </p>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>No Analysis Data Available</CardTitle>
            <CardDescription>
              To generate performance comparisons, you need both baseline and enhanced experiments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <h3 className="font-semibold">Required Experiment Structure:</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-start gap-2">
                  <Badge variant="outline" className="mt-0.5">1</Badge>
                  <div>
                    <p className="font-medium">🔵 Run a Baseline Experiment</p>
                    <p className="text-muted-foreground">
                      Go to Benchmarking → Select "Baseline (No Enhancements)" → Start Benchmark
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Badge variant="outline" className="mt-0.5">2</Badge>
                  <div>
                    <p className="font-medium">🚀 Run an Enhanced Experiment</p>
                    <p className="text-muted-foreground">
                      Go to Benchmarking → Select "Enhanced" → Turn ON one or more strategies → Start Benchmark
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button asChild data-testid="button-go-to-benchmarking">
                <a href="/benchmarking">Go to Benchmarking</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Performance Analysis
          </h1>
          <p className="text-muted-foreground mt-2">
            Statistical comparison of baseline vs. enhanced configurations
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExportAnalyses('csv')} data-testid="button-export-analyses-csv" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExportAnalyses('json')} data-testid="button-export-analyses-json" className="gap-2">
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
        </div>
      </div>

      {/* Explanation Card */}
      <Card className="bg-muted/30">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <div className="space-y-2 text-sm">
              <p className="font-medium text-foreground">Understanding Baseline vs. Enhanced Experiments</p>
              <div className="grid gap-2 md:grid-cols-2">
                <div>
                  <span className="font-semibold text-foreground">🔵 Baseline:</span>
                  <span className="text-muted-foreground"> Raw, unoptimized database performance with no enhancement strategies applied. Represents the control group in your research.</span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">🚀 Enhanced:</span>
                  <span className="text-muted-foreground"> Optimized performance using strategies like connection pooling, request batching, or pre-warming. Compared against baseline to measure improvement.</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                ℹ️ Use the filters below to select which enhancement strategy to analyze. If you run multiple baselines, the <strong>most recent baseline</strong> is used.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Experiment to Analyze</CardTitle>
          <CardDescription>Choose which experiment comparison to view</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="experiment-filter" className="text-sm font-medium">
                Experiment
              </Label>
              <Select value={selectedEnhancement} onValueChange={setSelectedEnhancement}>
                <SelectTrigger id="experiment-filter" data-testid="select-experiment-filter">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {allEnhancedExperiments.length > 0 
                      ? `First Available` 
                      : 'All Experiments'}
                  </SelectItem>
                  {allEnhancedExperiments.map((experiment) => {
                    const experimentNumber = allExperiments?.findIndex(e => e.id === experiment.id);
                    const displayNumber = experimentNumber !== undefined && experimentNumber >= 0 
                      ? allExperiments!.length - experimentNumber 
                      : '?';
                    const enhancementLabel = getEnhancementLabel(experiment.enhancementStrategy);
                    return (
                      <SelectItem key={experiment.id} value={experiment.id}>
                        Experiment {displayNumber} - {enhancementLabel}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {displayComparisons && displayComparisons.length > 0 && (
              <div className="p-4 bg-muted/30 rounded-md border space-y-2">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Currently Viewing</p>
                  <p className="text-sm font-semibold text-foreground mt-1">
                    {displayComparisons.length} provider{displayComparisons.length !== 1 ? 's' : ''}: {displayComparisons.map(c => c.provider.replace(" Serverless v2", "").replace(" DB", "")).join(", ")}
                  </p>
                </div>
                <div className="pt-2 border-t border-border/50">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Enhancement Strategies Used</p>
                  <p className="text-sm text-foreground mt-1">
                    🔵 Baseline vs 🚀 {getEnhancementLabel(displayComparisons[0].enhancedExperiment.enhancementStrategy)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="throughput" data-testid="tab-throughput">Throughput</TabsTrigger>
          <TabsTrigger value="latency" data-testid="tab-latency">Latency</TabsTrigger>
          <TabsTrigger value="cost" data-testid="tab-cost">Cost Analysis</TabsTrigger>
          <TabsTrigger value="statistical" data-testid="tab-statistical">Statistical Tests</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {displayComparisons && displayComparisons.length > 0 ? (
            <div className="grid gap-6">
              {displayComparisons.map((comparison, index) => (
                <Card key={index}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <CardTitle className="text-base">{comparison.provider}</CardTitle>
                        <div className="flex flex-wrap gap-2 items-center">
                          <Badge variant="outline" className="text-xs">
                            🔵 Baseline
                          </Badge>
                          <span className="text-xs text-muted-foreground">vs</span>
                          <Badge className="text-xs">
                            🚀 {getEnhancementLabel(comparison.enhancedExperiment.enhancementStrategy)}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Baseline Run</p>
                        <p className="text-xs font-mono">
                          {formatDistanceToNow(new Date(comparison.baselineExperiment.createdAt!), { addSuffix: true })}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Enhanced Run</p>
                        <p className="text-xs font-mono">
                          {formatDistanceToNow(new Date(comparison.enhancedExperiment.createdAt!), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">Throughput</span>
                          <div className="flex items-center gap-2">
                            {getTrendIcon(comparison.improvement.throughput)}
                            <span className="text-sm font-semibold" data-testid={`text-throughput-improvement-${index}`}>
                              {comparison.improvement.throughput > 0 ? '+' : ''}
                              {comparison.improvement.throughput.toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {comparison.baseline.avgThroughput.toFixed(0)} → {comparison.enhanced.avgThroughput.toFixed(0)} req/s
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">Latency</span>
                          <div className="flex items-center gap-2">
                            {getTrendIcon(-comparison.improvement.latency)}
                            <span className="text-sm font-semibold" data-testid={`text-latency-improvement-${index}`}>
                              {comparison.improvement.latency > 0 ? '-' : '+'}
                              {Math.abs(comparison.improvement.latency).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {comparison.baseline.avgLatency.toFixed(0)} → {comparison.enhanced.avgLatency.toFixed(0)} ms
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">Cost Efficiency</span>
                          <span className="text-sm font-semibold">
                            ${comparison.enhanced.totalCost.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {(comparison.enhanced.costEfficiency ?? 0).toFixed(2)} req/$
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">Stability</span>
                          <span className="text-sm font-semibold">
                            {(comparison.enhanced.stability ?? 0).toFixed(3)}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Variance coefficient
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">
                  No comparisons available for the selected filters. Try selecting a different enhancement strategy or provider.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="throughput">
          <Card>
            <CardHeader>
              <CardTitle>Throughput Comparison</CardTitle>
              <CardDescription>Baseline vs. Enhanced across cloud providers</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="provider" stroke="hsl(var(--muted-foreground))" />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    label={{ value: "Throughput (req/s)", angle: -90, position: "insideLeft" }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--popover))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)"
                    }}
                  />
                  <Legend />
                  <Bar dataKey="baselineThroughput" fill="hsl(var(--chart-5))" name="Baseline" />
                  <Bar dataKey="enhancedThroughput" fill="hsl(var(--chart-3))" name="Enhanced" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="latency">
          <Card>
            <CardHeader>
              <CardTitle>Latency Comparison</CardTitle>
              <CardDescription>Average response times across configurations</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={performanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="provider" stroke="hsl(var(--muted-foreground))" />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))"
                    label={{ value: "Latency (ms)", angle: -90, position: "insideLeft" }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--popover))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)"
                    }}
                  />
                  <Legend />
                  <Bar dataKey="baselineLatency" fill="hsl(var(--chart-1))" name="Baseline" />
                  <Bar dataKey="enhancedLatency" fill="hsl(var(--chart-2))" name="Enhanced" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cost">
          <Card>
            <CardHeader>
              <CardTitle>Cost vs. Performance</CardTitle>
              <CardDescription>Trade-off analysis between cost and throughput</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis 
                    type="number" 
                    dataKey="cost" 
                    name="Cost"
                    stroke="hsl(var(--muted-foreground))"
                    label={{ value: "Cost (USD)", position: "insideBottom", offset: -5 }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="throughput" 
                    name="Throughput"
                    stroke="hsl(var(--muted-foreground))"
                    label={{ value: "Throughput (req/s)", angle: -90, position: "insideLeft" }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--popover))", 
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)"
                    }}
                    cursor={{ strokeDasharray: '3 3' }}
                  />
                  <Legend />
                  <Scatter 
                    name="Baseline" 
                    data={costPerformanceData.filter(d => d.type === 'Baseline')} 
                    fill="hsl(var(--chart-1))" 
                  />
                  <Scatter 
                    name="Enhanced" 
                    data={costPerformanceData.filter(d => d.type === 'Enhanced')} 
                    fill="hsl(var(--chart-2))" 
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statistical">
          <Card>
            <CardHeader>
              <CardTitle>Statistical Validation</CardTitle>
              <CardDescription>Hypothesis testing and significance analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {statisticalResults?.map((result, index) => (
                  <div key={index} className="border-b border-border pb-6 last:border-0">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-foreground">{result.comparisonName}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Baseline vs. Enhanced Configuration
                        </p>
                      </div>
                      {getSignificanceBadge(result.tTestPValue)}
                    </div>
                    
                    <div className="grid gap-4 md:grid-cols-3 mt-4">
                      <div>
                        <p className="text-xs text-muted-foreground">t-Test p-value</p>
                        <p className="text-sm font-mono font-semibold mt-1">
                          {result.tTestPValue.toFixed(4)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Effect Size (Cohen's d)</p>
                        <p className="text-sm font-mono font-semibold mt-1">
                          {result.effectSize.toFixed(3)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">95% Confidence Interval</p>
                        <p className="text-sm font-mono font-semibold mt-1">
                          [{result.confidenceInterval[0].toFixed(2)}, {result.confidenceInterval[1].toFixed(2)}]
                        </p>
                      </div>
                    </div>

                    {result.isStatisticallySignificant ? (
                      <p className="text-xs text-chart-3 mt-3">
                        ✓ Results are statistically significant - enhancement strategy shows measurable improvement
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground mt-3">
                        Results do not reach statistical significance threshold (p &lt; 0.05)
                      </p>
                    )}
                  </div>
                ))}

                {(!statisticalResults || statisticalResults.length === 0) && (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>No statistical analyses available yet</p>
                    <p className="text-xs mt-2">Run experiments to generate comparative data</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
