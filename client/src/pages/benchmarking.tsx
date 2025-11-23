import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PlayCircle, StopCircle, Loader2, Info } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { CloudProvider, WorkloadType, LiveMetrics, Experiment } from "@shared/schema";

export default function Benchmarking() {
  const { toast } = useToast();
  const [provider, setProvider] = useState<CloudProvider>("AWS Aurora Serverless v2");
  const [workloadType, setWorkloadType] = useState<WorkloadType>("read-heavy");
  const [concurrency, setConcurrency] = useState([500]);
  const [duration, setDuration] = useState([60]);
  const [experimentMode, setExperimentMode] = useState<"baseline" | "enhanced">("baseline");
  const [enableConnectionPooling, setEnableConnectionPooling] = useState(false);
  const [enableBatching, setEnableBatching] = useState(false);
  const [enablePreWarming, setEnablePreWarming] = useState(false);

  const { data: liveMetrics, isLoading: metricsLoading } = useQuery<LiveMetrics[]>({
    queryKey: ["/api/benchmarks/live-metrics"],
    refetchInterval: 1000,
  });

  // Fetch all experiments to find most recent baseline
  const { data: allExperiments } = useQuery<Experiment[]>({
    queryKey: ["/api/experiments"],
  });

  // Auto-fill parameters from most recent baseline when switching to enhanced mode
  useEffect(() => {
    if (experimentMode === "enhanced" && allExperiments) {
      // Find most recent baseline experiment
      const baselineExperiments = allExperiments.filter(e => e.enhancementStrategy === "baseline");
      if (baselineExperiments.length > 0) {
        const mostRecentBaseline = baselineExperiments.sort((a, b) => 
          new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
        )[0];
        
        // Auto-fill parameters from baseline
        setProvider(mostRecentBaseline.provider as CloudProvider);
        setWorkloadType(mostRecentBaseline.workloadType as WorkloadType);
        setConcurrency([mostRecentBaseline.concurrency]);
        setDuration([mostRecentBaseline.duration]);
      }
    }
  }, [experimentMode, allExperiments]);

  const startBenchmark = useMutation({
    mutationFn: () => apiRequest("POST", "/api/benchmarks/start", {
      provider,
      workloadType,
      concurrency: concurrency[0],
      duration: duration[0],
      enableConnectionPooling,
      enableBatching,
      enablePreWarming,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/experiments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Benchmark Started",
        description: "Real-time metrics will appear below. Check the Experiments page to see your new experiment!",
      });
    },
  });

  const stopBenchmark = useMutation({
    mutationFn: () => apiRequest("POST", "/api/benchmarks/stop", {}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/experiments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Benchmark Stopped",
        description: "Results have been saved. Visit the Experiments page to view details!",
      });
    },
  });

  const chartData = liveMetrics?.map((m, i) => ({
    time: i,
    throughput: m.throughput,
    latency: m.latency,
  })) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Benchmarking Suite
        </h1>
        <p className="text-muted-foreground mt-2">
          Configure and execute performance experiments across serverless database providers
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Experiment Configuration</CardTitle>
            <CardDescription>
              Define workload parameters and enhancement strategies
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="provider">Cloud Provider</Label>
                <Select 
                  value={provider} 
                  onValueChange={(v) => setProvider(v as CloudProvider)}
                  disabled={experimentMode === "enhanced"}
                >
                  <SelectTrigger id="provider" data-testid="select-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AWS Aurora Serverless v2">AWS Aurora Serverless v2</SelectItem>
                    <SelectItem value="Azure Cosmos DB">Azure Cosmos DB</SelectItem>
                    <SelectItem value="Google Firestore">Google Firestore</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="workload">Workload Type</Label>
                <Select 
                  value={workloadType} 
                  onValueChange={(v) => setWorkloadType(v as WorkloadType)}
                  disabled={experimentMode === "enhanced"}
                >
                  <SelectTrigger id="workload" data-testid="select-workload">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="read-heavy">Read-Heavy (70% reads)</SelectItem>
                    <SelectItem value="write-heavy">Write-Heavy (70% writes)</SelectItem>
                    <SelectItem value="mixed">Mixed (50/50)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Concurrent Users: <span className="font-mono text-sm">{concurrency[0].toLocaleString()}</span></Label>
                <span className="text-xs text-muted-foreground">100 - 100,000</span>
              </div>
              <Slider
                value={concurrency}
                onValueChange={setConcurrency}
                min={100}
                max={100000}
                step={500}
                data-testid="slider-concurrency"
                disabled={experimentMode === "enhanced"}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Duration: <span className="font-mono text-sm">{duration[0]}s</span></Label>
                <span className="text-xs text-muted-foreground">30s - 300s</span>
              </div>
              <Slider
                value={duration}
                onValueChange={setDuration}
                min={30}
                max={300}
                step={30}
                data-testid="slider-duration"
                disabled={experimentMode === "enhanced"}
              />
            </div>

            <div className="space-y-4 border-t border-border pt-4">
              <div className="space-y-3">
                <Label htmlFor="experiment-mode">Experiment Mode</Label>
                <Select 
                  value={experimentMode} 
                  onValueChange={(v) => {
                    setExperimentMode(v as "baseline" | "enhanced");
                    if (v === "baseline") {
                      setEnableConnectionPooling(false);
                      setEnableBatching(false);
                      setEnablePreWarming(false);
                    }
                  }}
                >
                  <SelectTrigger id="experiment-mode" data-testid="select-experiment-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baseline">
                      🔵 Baseline (No Enhancements)
                    </SelectItem>
                    <SelectItem value="enhanced">
                      🚀 Enhanced (With Optimizations)
                    </SelectItem>
                  </SelectContent>
                </Select>
                
                {experimentMode === "baseline" ? (
                  <div className="bg-muted/50 p-4 rounded-lg border border-border">
                    <p className="text-sm text-muted-foreground">
                      <span className="font-semibold text-foreground">Baseline Mode:</span> This experiment will run with 
                      <span className="font-medium"> no enhancement strategies</span>, providing raw database performance metrics 
                      for comparison against enhanced experiments.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                      <p className="text-sm text-muted-foreground mb-3">
                        <span className="font-semibold text-foreground">Enhanced Mode:</span> Select one or more optimization 
                        strategies to improve database performance.
                      </p>
                    </div>
                    {allExperiments && allExperiments.filter(e => e.enhancementStrategy === "baseline").length > 0 ? (
                      <div className="bg-chart-3/10 p-3 rounded-lg border border-chart-3/30 flex gap-2">
                        <Info className="h-4 w-4 text-chart-3 mt-0.5 flex-shrink-0" />
                        <div className="text-xs text-muted-foreground">
                          <span className="font-semibold text-foreground">Scientific Validity:</span> Parameters have been auto-filled 
                          from your most recent baseline experiment to ensure valid comparison. Only enhancement strategies can be changed.
                        </div>
                      </div>
                    ) : allExperiments ? (
                      <div className="bg-destructive/10 p-3 rounded-lg border border-destructive/30 flex gap-2">
                        <Info className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                        <div className="text-xs">
                          <span className="font-semibold text-foreground">No Baseline Found:</span>{" "}
                          <span className="text-muted-foreground">
                            Please switch to <strong>Baseline Mode</strong> and run at least one baseline experiment first. 
                            Enhanced experiments need a baseline for valid comparison.
                          </span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>

            {experimentMode === "enhanced" && (
              <div className="space-y-4 border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground">Enhancement Strategies</h3>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="pooling">Adaptive Connection Pooling</Label>
                    <p className="text-xs text-muted-foreground">Maintain warm connections</p>
                  </div>
                  <Switch
                    id="pooling"
                    checked={enableConnectionPooling}
                    onCheckedChange={setEnableConnectionPooling}
                    data-testid="switch-connection-pooling"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="batching">Request Batching</Label>
                    <p className="text-xs text-muted-foreground">Aggregate operations</p>
                  </div>
                  <Switch
                    id="batching"
                    checked={enableBatching}
                    onCheckedChange={setEnableBatching}
                    data-testid="switch-batching"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="prewarming">Database Pre-warming</Label>
                    <p className="text-xs text-muted-foreground">Eliminate cold starts</p>
                  </div>
                  <Switch
                    id="prewarming"
                    checked={enablePreWarming}
                    onCheckedChange={setEnablePreWarming}
                    data-testid="switch-pre-warming"
                  />
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-4">
              <Button
                onClick={() => startBenchmark.mutate()}
                disabled={
                  startBenchmark.isPending || 
                  (experimentMode === "enhanced" && allExperiments && allExperiments.filter(e => e.enhancementStrategy === "baseline").length === 0)
                }
                data-testid="button-start-benchmark"
                className="gap-2"
              >
                {startBenchmark.isPending ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Starting...</>
                ) : (
                  <><PlayCircle className="h-4 w-4" /> Start Benchmark</>
                )}
              </Button>
              <Button
                variant="destructive"
                onClick={() => stopBenchmark.mutate()}
                disabled={stopBenchmark.isPending}
                data-testid="button-stop-benchmark"
                className="gap-2"
              >
                <StopCircle className="h-4 w-4" />
                Stop
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Current Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">Provider</p>
              <Badge variant="outline" className="mt-1">{provider}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Workload</p>
              <Badge variant="outline" className="mt-1">{workloadType}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Concurrency</p>
              <p className="text-lg font-mono font-semibold">{concurrency[0]} users</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Duration</p>
              <p className="text-lg font-mono font-semibold">{duration[0]}s</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-2">Active Enhancements</p>
              <div className="space-y-1">
                {enableConnectionPooling && (
                  <Badge className="text-xs">Connection Pooling</Badge>
                )}
                {enableBatching && (
                  <Badge className="text-xs">Request Batching</Badge>
                )}
                {enablePreWarming && (
                  <Badge className="text-xs">Pre-warming</Badge>
                )}
                {!enableConnectionPooling && !enableBatching && !enablePreWarming && (
                  <Badge variant="outline" className="text-xs">Baseline (None)</Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Real-Time Performance Metrics</CardTitle>
          <CardDescription>
            Live monitoring of throughput and latency during benchmark execution
          </CardDescription>
        </CardHeader>
        <CardContent>
          {metricsLoading ? (
            <div className="h-80 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="time" 
                  stroke="hsl(var(--muted-foreground))"
                  label={{ value: "Time (s)", position: "insideBottom", offset: -5 }}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="hsl(var(--chart-2))"
                  label={{ value: "Throughput (req/s)", angle: -90, position: "insideLeft" }}
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  stroke="hsl(var(--chart-1))"
                  label={{ value: "Latency (ms)", angle: 90, position: "insideRight" }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--popover))", 
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)"
                  }}
                />
                <Legend />
                <Line 
                  yAxisId="left"
                  type="monotone" 
                  dataKey="throughput" 
                  stroke="hsl(var(--chart-2))" 
                  name="Throughput"
                  strokeWidth={2}
                  dot={false}
                />
                <Line 
                  yAxisId="right"
                  type="monotone" 
                  dataKey="latency" 
                  stroke="hsl(var(--chart-1))" 
                  name="Latency"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-80 flex flex-col items-center justify-center text-muted-foreground">
              <PlayCircle className="h-12 w-12 mb-4" />
              <p className="text-sm">Start a benchmark to see live metrics</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
