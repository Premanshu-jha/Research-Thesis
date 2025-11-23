import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Database, Zap, Package, Settings2 } from "lucide-react";

export default function Configuration() {
  const providers = [
    {
      name: "AWS Aurora Serverless v2",
      icon: Database,
      color: "text-chart-1",
      features: ["Auto-scaling ACUs", "Read replicas", "Instant scaling", "MySQL/PostgreSQL compatible"],
      baseline: { minACU: 0.5, maxACU: 128, scalingIncrement: 0.5 },
    },
    {
      name: "Azure Cosmos DB",
      icon: Database,
      color: "text-chart-2",
      features: ["Request Units (RU/s)", "Multi-region", "Automatic indexing", "99.999% SLA"],
      baseline: { minRU: 400, maxRU: "unlimited", scalingIncrement: 100 },
    },
    {
      name: "Google Firestore",
      icon: Database,
      color: "text-chart-3",
      features: ["Automatic scaling", "Real-time sync", "Mobile SDKs", "Strong consistency"],
      baseline: { reads: "50K/day free", writes: "20K/day free", storage: "1GB free" },
    },
  ];

  const enhancements = [
    {
      name: "Adaptive Connection Pooling",
      icon: Package,
      description: "Maintains a pool of warm database connections to reduce connection establishment latency",
      implementation: [
        "Min pool size: 10 connections",
        "Max pool size: 100 connections",
        "Idle timeout: 30 seconds",
        "Connection validation on checkout",
      ],
      expectedImprovement: "15-25% latency reduction",
    },
    {
      name: "Request Batching",
      icon: Zap,
      description: "Aggregates multiple small operations into batched transactions for improved throughput",
      implementation: [
        "Batch window: 100ms",
        "Max batch size: 25 operations",
        "Automatic flush on timeout",
        "Transaction consistency guaranteed",
      ],
      expectedImprovement: "30-40% throughput increase",
    },
    {
      name: "Pre-warming",
      icon: Settings2,
      description: "Maintains minimal warm compute capacity to eliminate cold start delays",
      implementation: [
        "Warm capacity: 20% of peak",
        "Ping interval: 60 seconds",
        "Gradual scale-down after peak",
        "Cost-aware pre-warming",
      ],
      expectedImprovement: "50-70% scaling lag reduction",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          System Configuration
        </h1>
        <p className="text-muted-foreground mt-2">
          Technical specifications and implementation details
        </p>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-foreground mb-4">Cloud Providers</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {providers.map((provider) => (
            <Card key={provider.name}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-md bg-muted ${provider.color}`}>
                    <provider.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{provider.name}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs text-muted-foreground mb-2">Key Features</Label>
                  <div className="space-y-1">
                    {provider.features.map((feature) => (
                      <p key={feature} className="text-xs text-foreground">• {feature}</p>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground mb-2">Baseline Configuration</Label>
                  <div className="space-y-1">
                    {Object.entries(provider.baseline).map(([key, value]) => (
                      <p key={key} className="text-xs text-foreground">
                        <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>: <span className="font-mono">{value}</span>
                      </p>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold text-foreground mb-4">Enhancement Strategies</h2>
        <div className="space-y-4">
          {enhancements.map((enhancement) => (
            <Card key={enhancement.name}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary text-primary-foreground">
                      <enhancement.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{enhancement.name}</CardTitle>
                      <CardDescription className="mt-1">{enhancement.description}</CardDescription>
                    </div>
                  </div>
                  <Badge className="text-xs">{enhancement.expectedImprovement}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  <div>
                    <Label className="text-xs text-muted-foreground mb-2">Implementation Details</Label>
                    <div className="space-y-1 mt-2">
                      {enhancement.implementation.map((detail) => (
                        <p key={detail} className="text-sm text-foreground">• {detail}</p>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground mb-2">Expected Impact</Label>
                    <p className="text-sm text-foreground mt-2">
                      {enhancement.name === "Adaptive Connection Pooling" && 
                        "Reduces connection establishment overhead, particularly beneficial for workloads with many short-lived connections. Improves consistency in response times."}
                      {enhancement.name === "Request Batching" && 
                        "Optimizes I/O operations by reducing round trips to the database. Most effective for write-heavy and mixed workloads with small operations."}
                      {enhancement.name === "Pre-warming" && 
                        "Eliminates cold start penalties during traffic spikes. Maintains minimal warm capacity to ensure immediate availability during scale-up events."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Evaluation Criteria</CardTitle>
          <CardDescription>Metrics used to assess performance improvements</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Throughput Improvement</h3>
              <p className="text-xs text-muted-foreground">
                Number of requests successfully handled per second compared to baseline configuration
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Latency Reduction</h3>
              <p className="text-xs text-muted-foreground">
                Average and 95th percentile response times under concurrent workloads
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Scalability</h3>
              <p className="text-xs text-muted-foreground">
                Ability to maintain acceptable performance as concurrency increases to 1,000+ users
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Cost Efficiency</h3>
              <p className="text-xs text-muted-foreground">
                Trade-offs between performance gains and associated cloud costs
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Stability</h3>
              <p className="text-xs text-muted-foreground">
                Variance in throughput/latency under bursty or unpredictable traffic patterns
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground mb-2">Scaling Lag</h3>
              <p className="text-xs text-muted-foreground">
                Time delay between demand increase and resource availability
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
