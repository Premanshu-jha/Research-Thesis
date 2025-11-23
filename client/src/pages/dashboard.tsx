import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  FlaskConical, 
  TrendingUp, 
  DollarSign, 
  Zap, 
  Activity,
  CheckCircle2
} from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: stats } = useQuery<{
    totalExperiments: number;
    activeExperiments: number;
    avgThroughputImprovement: number;
    avgLatencyReduction: number;
    totalCostSavings: number;
    completedAnalyses: number;
  }>({
    queryKey: ["/api/dashboard/stats"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
  });

  const statCards = [
    {
      title: "Total Experiments",
      value: stats?.totalExperiments || 0,
      icon: FlaskConical,
      description: "Across all cloud providers",
      color: "text-chart-2",
    },
    {
      title: "Active Benchmarks",
      value: stats?.activeExperiments || 0,
      icon: Activity,
      description: "Currently running",
      color: "text-chart-3",
    },
    {
      title: "Avg Throughput Gain",
      value: `${(stats?.avgThroughputImprovement || 0).toFixed(1)}%`,
      icon: TrendingUp,
      description: "Performance improvement",
      color: "text-chart-3",
    },
    {
      title: "Avg Latency Reduction",
      value: `${(stats?.avgLatencyReduction || 0).toFixed(1)}%`,
      icon: Zap,
      description: "Response time improvement",
      color: "text-chart-2",
    },
    {
      title: "Cost Efficiency",
      value: `$${(stats?.totalCostSavings || 0).toFixed(2)}`,
      icon: DollarSign,
      description: "Estimated savings",
      color: "text-chart-1",
    },
    {
      title: "Completed Analyses",
      value: stats?.completedAnalyses || 0,
      icon: CheckCircle2,
      description: "Statistical validations",
      color: "text-chart-4",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Research Dashboard
        </h1>
        <p className="text-muted-foreground mt-2">
          Enhancing Scalability of Serverless Databases for High-Concurrency Applications
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => (
          <Card key={stat.title} data-testid={`card-stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground" data-testid={`text-stat-value-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}>
                {stat.value}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Link href="/benchmarking">
            <Button data-testid="button-start-benchmark" className="gap-2">
              <FlaskConical className="h-4 w-4" />
              Start New Benchmark
            </Button>
          </Link>
          <Link href="/analysis">
            <Button variant="outline" data-testid="button-view-analysis" className="gap-2">
              <Activity className="h-4 w-4" />
              View Analysis
            </Button>
          </Link>
          <Link href="/thesis">
            <Button variant="outline" data-testid="button-generate-report" className="gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Generate Thesis Report
            </Button>
          </Link>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Research Objectives</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-chart-3 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Benchmark Baseline Performance</p>
                <p className="text-xs text-muted-foreground">AWS Aurora, Azure Cosmos DB, Google Firestore</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-chart-3 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Implement Enhancement Strategies</p>
                <p className="text-xs text-muted-foreground">Connection pooling, batching, pre-warming</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-chart-3 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">Analyze Performance Trade-offs</p>
                <p className="text-xs text-muted-foreground">Cost efficiency and scalability validation</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enhancement Techniques</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Adaptive Connection Pooling</p>
              <p className="text-xs text-muted-foreground">Maintains warm connections to minimize startup latency</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Request Batching</p>
              <p className="text-xs text-muted-foreground">Aggregates operations for optimized throughput</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">Pre-warming</p>
              <p className="text-xs text-muted-foreground">Maintains minimal warm capacity to avoid cold starts</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
