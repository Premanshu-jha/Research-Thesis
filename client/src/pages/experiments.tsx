import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { PlayCircle, Clock, Database, Users, Download } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import type { Experiment, ExperimentResult } from "@shared/schema";

export default function Experiments() {
  const { toast } = useToast();
  const { data: experiments } = useQuery<(Experiment & { result?: ExperimentResult })[]>({
    queryKey: ["/api/experiments"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  const handleExport = (format: 'csv' | 'json') => {
    window.open(`/api/export/experiments?format=${format}`, '_blank');
    toast({
      title: "Export Started",
      description: `Downloading experiments as ${format.toUpperCase()}`,
    });
  };

  const getEnhancementBadge = (strategy: string) => {
    const badges = {
      baseline: { variant: "outline" as const, label: "Baseline" },
      "connection-pooling": { variant: "default" as const, label: "Connection Pooling" },
      "request-batching": { variant: "default" as const, label: "Request Batching" },
      "pre-warming": { variant: "default" as const, label: "Pre-warming" },
      "combined": { variant: "default" as const, label: "Combined Strategies" },
    };
    
    // Handle comma-separated strategies (e.g., "connection-pooling,request-batching")
    if (strategy.includes(",")) {
      const strategies = strategy.split(",");
      const labels = strategies.map(s => badges[s.trim() as keyof typeof badges]?.label || s.trim());
      return <Badge variant="default" className="text-xs">{labels.join(" + ")}</Badge>;
    }
    
    const config = badges[strategy as keyof typeof badges];
    if (!config) {
      // Unknown strategy - show as-is with default variant
      return <Badge variant="default" className="text-xs">{strategy}</Badge>;
    }
    return <Badge variant={config.variant} className="text-xs">{config.label}</Badge>;
  };

  const getWorkloadBadge = (workload: string) => {
    const colors = {
      "read-heavy": "bg-chart-2 text-white",
      "write-heavy": "bg-chart-1 text-white",
      "mixed": "bg-chart-4 text-white",
    };
    return <Badge className={`text-xs ${colors[workload as keyof typeof colors]}`}>{workload}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Experiments
          </h1>
          <p className="text-muted-foreground mt-2">
            Track and manage all benchmark experiments
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport('csv')} data-testid="button-export-csv" className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('json')} data-testid="button-export-json" className="gap-2">
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
          <Link href="/benchmarking">
            <Button data-testid="button-new-experiment" className="gap-2">
              <PlayCircle className="h-4 w-4" />
              New Experiment
            </Button>
          </Link>
        </div>
      </div>

      {experiments && experiments.length > 0 ? (
        <div className="grid gap-4">
          {experiments.map((experiment, index) => (
            <Card key={experiment.id} data-testid={`card-experiment-${index}`}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <CardTitle className="text-lg">Experiment {experiments.length - index}</CardTitle>
                      {getEnhancementBadge(experiment.enhancementStrategy)}
                    </div>
                    <p className="text-sm text-muted-foreground">{experiment.name}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="outline" className="text-xs">
                        <Database className="h-3 w-3 mr-1" />
                        {experiment.provider}
                      </Badge>
                      {getWorkloadBadge(experiment.workloadType)}
                    </div>
                  </div>
                  {experiment.createdAt && (
                    <div className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(experiment.createdAt), { addSuffix: true })}
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Concurrency</p>
                    <p className="text-lg font-semibold text-foreground flex items-center gap-2 mt-1">
                      <Users className="h-4 w-4" />
                      {experiment.concurrency} users
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="text-lg font-semibold text-foreground flex items-center gap-2 mt-1">
                      <Clock className="h-4 w-4" />
                      {experiment.duration}s
                    </p>
                  </div>
                  {experiment.result && (
                    <>
                      <div>
                        <p className="text-xs text-muted-foreground">Avg Throughput</p>
                        <p className="text-lg font-mono font-semibold text-foreground mt-1">
                          {experiment.result.avgThroughput.toFixed(0)} req/s
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Avg Latency</p>
                        <p className="text-lg font-mono font-semibold text-foreground mt-1">
                          {experiment.result.avgLatency.toFixed(0)} ms
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {experiment.result && (
                  <div className="grid gap-4 md:grid-cols-3 mt-4 pt-4 border-t border-border">
                    <div>
                      <p className="text-xs text-muted-foreground">P95 Latency</p>
                      <p className="text-sm font-mono text-foreground mt-1">
                        {experiment.result.p95Latency.toFixed(0)} ms
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Scaling Lag</p>
                      <p className="text-sm font-mono text-foreground mt-1">
                        {experiment.result.avgScalingLag.toFixed(0)} ms
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total Cost</p>
                      <p className="text-sm font-mono text-foreground mt-1">
                        ${experiment.result.totalCost.toFixed(2)}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <PlayCircle className="h-16 w-16 mb-4" />
            <p className="text-lg font-medium">No experiments yet</p>
            <p className="text-sm mt-2">Start your first benchmark to begin collecting data</p>
            <Link href="/benchmarking">
              <Button className="mt-6 gap-2">
                <PlayCircle className="h-4 w-4" />
                Create Experiment
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
