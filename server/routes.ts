import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { getSimulator } from "./simulation/database-simulators";
import { aggregateMetrics, tTest, cohensD, confidenceInterval } from "./simulation/statistical-analysis";
import {
  generateChapter1,
  generateChapter2,
  generateChapter3,
  generateChapter4Implementation,
  generateChapter5Results,
  generateChapter6Conclusions,
  generateAbstract,
} from "./simulation/thesis-generator";
import type { CloudProvider, WorkloadType, LiveMetrics } from "@shared/schema";

// Active benchmark state
let activeBenchmark: {
  experimentId: string;
  startTime: number;
  duration: number;
  liveMetrics: LiveMetrics[];
  isRunning: boolean;
} | null = null;

export async function registerRoutes(app: Express): Promise<Server> {
  // Dashboard statistics
  app.get("/api/dashboard/stats", async (req, res) => {
    const experiments = await storage.getAllExperiments();
    const results = await storage.getAllResults();
    
    const activeExperiments = experiments.filter(e => {
      const createdAt = new Date(e.createdAt!).getTime();
      const now = Date.now();
      return (now - createdAt) < 300000; // Active within last 5 minutes
    }).length;

    const avgThroughputImprovement = results.length > 0
      ? results.reduce((sum, r) => sum + (r.throughputImprovement || 0), 0) / results.length
      : 0;

    const avgLatencyReduction = results.length > 0
      ? results.reduce((sum, r) => sum + Math.abs(r.latencyReduction || 0), 0) / results.length
      : 0;

    const totalCostSavings = results.length > 0
      ? results.reduce((sum, r) => sum + (r.costEfficiency || 0), 0) * 0.1
      : 0;

    const completedAnalyses = (await storage.getStatisticalAnalyses()).length;

    res.json({
      totalExperiments: experiments.length,
      activeExperiments,
      avgThroughputImprovement,
      avgLatencyReduction,
      totalCostSavings,
      completedAnalyses,
    });
  });

  // Experiments
  app.get("/api/experiments", async (req, res) => {
    const experiments = await storage.getAllExperiments();
    const experimentsWithResults = await Promise.all(
      experiments.map(async (exp) => {
        const result = await storage.getResult(exp.id);
        return { ...exp, result };
      })
    );
    res.json(experimentsWithResults);
  });

  app.post("/api/experiments", async (req, res) => {
    const experiment = await storage.createExperiment(req.body);
    res.json(experiment);
  });

  // Benchmarking
  app.post("/api/benchmarks/start", async (req, res) => {
    const {
      provider,
      workloadType,
      concurrency,
      duration,
      enableConnectionPooling,
      enableBatching,
      enablePreWarming,
    } = req.body;

    // Determine enhancement strategy - store ALL enabled strategies
    const enabledStrategies: string[] = [];
    if (enableConnectionPooling) enabledStrategies.push("connection-pooling");
    if (enableBatching) enabledStrategies.push("request-batching");
    if (enablePreWarming) enabledStrategies.push("pre-warming");
    
    // Store as comma-separated string (e.g., "connection-pooling,request-batching")
    const enhancementStrategy = enabledStrategies.length > 0 
      ? enabledStrategies.join(",") 
      : "baseline";
    
    const enhancements = { pooling: enableConnectionPooling, batching: enableBatching, prewarming: enablePreWarming };

    // Create experiment
    const experiment = await storage.createExperiment({
      name: `${provider} - ${workloadType} (${concurrency} users)`,
      provider: provider as CloudProvider,
      workloadType: workloadType as WorkloadType,
      concurrency,
      duration,
      enhancementStrategy,
    });

    // Start simulation
    activeBenchmark = {
      experimentId: experiment.id,
      startTime: Date.now(),
      duration: duration * 1000,
      liveMetrics: [],
      isRunning: true,
    };

    // Run simulation in background
    runSimulation(
      experiment.id,
      provider as CloudProvider,
      workloadType as WorkloadType,
      concurrency,
      duration,
      enhancements
    );

    res.json({ experimentId: experiment.id, status: "started" });
  });

  app.post("/api/benchmarks/stop", async (req, res) => {
    if (activeBenchmark) {
      activeBenchmark.isRunning = false;
    }
    res.json({ status: "stopped" });
  });

  app.get("/api/benchmarks/live-metrics", async (req, res) => {
    if (activeBenchmark && activeBenchmark.isRunning) {
      res.json(activeBenchmark.liveMetrics);
    } else {
      res.json([]);
    }
  });

  // Analysis - Get all experiments with results for comparison selection
  app.get("/api/analysis/experiments", async (req, res) => {
    const experiments = await storage.getAllExperiments();
    const experimentsWithResults = await Promise.all(
      experiments.map(async (exp) => {
        const result = await storage.getResult(exp.id);
        return { ...exp, result };
      })
    );
    res.json(experimentsWithResults);
  });

  // Analysis - Compare specific baseline vs enhanced experiments
  app.get("/api/analysis/compare", async (req, res) => {
    const { baselineId, enhancedId } = req.query;

    if (!baselineId || !enhancedId) {
      return res.status(400).json({ error: "Both baselineId and enhancedId are required" });
    }

    const baselineExp = await storage.getExperiment(baselineId as string);
    const enhancedExp = await storage.getExperiment(enhancedId as string);

    if (!baselineExp || !enhancedExp) {
      return res.status(404).json({ error: "Experiments not found" });
    }

    const baselineResult = await storage.getResult(baselineId as string);
    const enhancedResult = await storage.getResult(enhancedId as string);

    if (!baselineResult || !enhancedResult) {
      return res.status(404).json({ error: "Results not found" });
    }

    res.json({
      baselineExperiment: baselineExp,
      enhancedExperiment: enhancedExp,
      baseline: baselineResult,
      enhanced: enhancedResult,
      improvement: {
        throughput: enhancedResult.throughputImprovement || 0,
        latency: enhancedResult.latencyReduction || 0,
        cost: ((enhancedResult.totalCost - baselineResult.totalCost) / baselineResult.totalCost) * 100,
        stability: baselineResult.stability && enhancedResult.stability 
          ? ((baselineResult.stability - enhancedResult.stability) / baselineResult.stability) * 100
          : 0,
      },
    });
  });

  // Analysis - Legacy endpoint (for backward compatibility)
  app.get("/api/analysis/comparisons", async (req, res) => {
    const results = await storage.getAllResults();
    const experiments = await storage.getAllExperiments();

    // Group by provider and show ALL comparisons (baseline vs each enhanced)
    const providers: CloudProvider[] = ["AWS Aurora Serverless v2", "Azure Cosmos DB", "Google Firestore"];
    const comparisons = [];

    for (const provider of providers) {
      const providerExperiments = experiments.filter(e => e.provider === provider);
      const baselineExps = providerExperiments.filter(e => e.enhancementStrategy === "baseline");
      const enhancedExps = providerExperiments.filter(e => e.enhancementStrategy !== "baseline");

      // Use the most recent baseline if multiple exist
      const baselineExp = baselineExps.sort((a, b) => 
        new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
      )[0];

      // Compare baseline against EACH enhanced experiment
      for (const enhancedExp of enhancedExps) {
        if (baselineExp && enhancedExp) {
          const baselineResult = await storage.getResult(baselineExp.id);
          const enhancedResult = await storage.getResult(enhancedExp.id);

          if (baselineResult && enhancedResult) {
            comparisons.push({
              provider,
              baselineExperiment: baselineExp,
              enhancedExperiment: enhancedExp,
              baseline: baselineResult,
              enhanced: enhancedResult,
              improvement: {
                throughput: enhancedResult.throughputImprovement || 0,
                latency: enhancedResult.latencyReduction || 0,
                cost: ((enhancedResult.totalCost - baselineResult.totalCost) / baselineResult.totalCost) * 100,
                stability: baselineResult.stability && enhancedResult.stability 
                  ? ((baselineResult.stability - enhancedResult.stability) / baselineResult.stability) * 100
                  : 0,
              },
            });
          }
        }
      }
    }

    res.json(comparisons);
  });

  app.get("/api/analysis/statistical", async (req, res) => {
    const analyses = await storage.getStatisticalAnalyses();
    res.json(analyses);
  });

  // Data Export - CSV/JSON
  app.get("/api/export/experiments", async (req, res) => {
    const format = req.query.format as string || 'json';
    const experiments = await storage.getAllExperiments();
    const experimentsWithResults = await Promise.all(
      experiments.map(async (exp) => {
        const result = await storage.getResult(exp.id);
        return { ...exp, result };
      })
    );

    if (format === 'csv') {
      const csv = convertExperimentsToCSV(experimentsWithResults);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=experiments.csv');
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=experiments.json');
      res.json(experimentsWithResults);
    }
  });

  app.get("/api/export/metrics/:experimentId", async (req, res) => {
    const { experimentId } = req.params;
    const format = req.query.format as string || 'json';
    const metrics = await storage.getMetricsByExperiment(experimentId);

    if (format === 'csv') {
      const csv = convertMetricsToCSV(metrics);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=metrics-${experimentId}.csv`);
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=metrics-${experimentId}.json`);
      res.json(metrics);
    }
  });

  app.get("/api/export/analyses", async (req, res) => {
    const format = req.query.format as string || 'json';
    const analyses = await storage.getStatisticalAnalyses();

    if (format === 'csv') {
      const csv = convertAnalysesToCSV(analyses);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=statistical-analyses.csv');
      res.send(csv);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=statistical-analyses.json');
      res.json(analyses);
    }
  });

  // Thesis generation
  app.get("/api/thesis/chapters", async (req, res) => {
    const chapters = await storage.getThesisChapters();
    res.json(chapters);
  });

  app.post("/api/thesis/generate", async (req, res) => {
    const metadata = req.body;

    // Clear existing content
    await storage.clearThesisContent();

    // Get data for content generation
    const results = await storage.getAllResults();
    const analyses = await storage.getStatisticalAnalyses();

    // Generate all chapters
    const chapters = [
      { number: 1, title: "Introduction", content: generateChapter1(metadata) },
      { number: 2, title: "Literature Review", content: generateChapter2() },
      { number: 3, title: "Research Methodology", content: generateChapter3() },
      { number: 4, title: "Implementation", content: generateChapter4Implementation(results) },
      { number: 5, title: "Results and Discussion", content: generateChapter5Results(results, analyses) },
      { number: 6, title: "Conclusions and Recommendations", content: generateChapter6Conclusions(results) },
    ];

    for (const chapter of chapters) {
      await storage.createThesisChapter({
        chapterNumber: chapter.number,
        chapterTitle: chapter.title,
        content: chapter.content,
        figures: [],
        tables: [],
      });
    }

    res.json({ status: "generated", chapters: chapters.length });
  });

  app.post("/api/thesis/export", async (req, res) => {
    const { format } = req.body;
    const chapters = await storage.getThesisChapters();

    // Simplified export (in real implementation, would use PDF/DOCX libraries)
    const content = chapters.map(c => `# Chapter ${c.chapterNumber}: ${c.chapterTitle}\n\n${c.content}`).join("\n\n---\n\n");

    res.json({
      filename: `thesis.${format}`,
      content,
      mimeType: format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
  });

  const httpServer = createServer(app);
  return httpServer;
}

// CSV conversion helpers
function escapeCSV(value: any): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  // Escape quotes by doubling them and wrap in quotes if contains comma, quote, or newline
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function convertExperimentsToCSV(experiments: any[]): string {
  const headers = ['ID', 'Name', 'Provider', 'Workload Type', 'Concurrency', 'Duration', 'Enhancement Strategy', 'Created At', 
    'Avg Throughput', 'Avg Latency', 'P95 Latency', 'P99 Latency', 'Throughput Improvement %', 'Latency Reduction %', 'Cost Efficiency', 'Stability'];
  
  if (experiments.length === 0) {
    return headers.join(',');
  }
  
  const rows = experiments.map(exp => [
    exp.id,
    exp.name,
    exp.provider,
    exp.workloadType,
    exp.concurrency,
    exp.duration,
    exp.enhancementStrategy,
    exp.createdAt,
    exp.result?.avgThroughput ?? '',
    exp.result?.avgLatency ?? '',
    exp.result?.p95Latency ?? '',
    exp.result?.p99Latency ?? '',
    exp.result?.throughputImprovement ?? '',
    exp.result?.latencyReduction ?? '',
    exp.result?.costEfficiency ?? '',
    exp.result?.stability ?? '',
  ].map(escapeCSV).join(','));
  
  return [headers.join(','), ...rows].join('\n');
}

function convertMetricsToCSV(metrics: any[]): string {
  const headers = ['ID', 'Experiment ID', 'Timestamp', 'Throughput', 'Latency Avg', 'Latency P50', 'Latency P95', 'Latency P99', 
    'Scaling Lag', 'Cost', 'Error Rate'];
  
  if (metrics.length === 0) {
    return headers.join(',');
  }
  
  const rows = metrics.map(m => [
    m.id,
    m.experimentId,
    m.timestamp,
    m.throughput,
    m.latencyAvg,
    m.latencyP50,
    m.latencyP95,
    m.latencyP99,
    m.scalingLag,
    m.cost,
    m.errorRate,
  ].map(escapeCSV).join(','));
  
  return [headers.join(','), ...rows].join('\n');
}

function convertAnalysesToCSV(analyses: any[]): string {
  const headers = ['ID', 'Comparison Name', 'Baseline Experiment ID', 'Enhanced Experiment ID', 'T-Test P-Value', 
    'Effect Size', 'Confidence Interval', 'Statistically Significant', 'Created At'];
  
  if (analyses.length === 0) {
    return headers.join(',');
  }
  
  const rows = analyses.map(a => [
    a.id,
    a.comparisonName,
    a.baselineExperimentId,
    a.enhancedExperimentId,
    a.tTestPValue ?? '',
    a.effectSize ?? '',
    JSON.stringify(a.confidenceInterval ?? {}),
    a.isStatisticallySignificant ? 'Yes' : 'No',
    a.createdAt,
  ].map(escapeCSV).join(','));
  
  return [headers.join(','), ...rows].join('\n');
}

// Background simulation runner
async function runSimulation(
  experimentId: string,
  provider: CloudProvider,
  workloadType: WorkloadType,
  concurrency: number,
  duration: number,
  enhancements: { pooling: boolean; batching: boolean; prewarming: boolean }
) {
  const simulator = getSimulator(provider);
  const metricsToCollect: any[] = [];

  // Run simulation for duration
  const startTime = Date.now();
  const endTime = startTime + (duration * 1000);
  let iteration = 0;

  while (Date.now() < endTime && activeBenchmark?.isRunning) {
    const result = simulator.simulate(concurrency, workloadType, enhancements);
    const timestamp = new Date();

    // Store metric
    const metric = await storage.createMetric({
      experimentId,
      timestamp,
      throughput: result.throughput,
      latencyAvg: result.latency,
      latencyP50: result.latency * 0.9,
      latencyP95: result.latency * 1.5,
      latencyP99: result.latency * 2.0,
      scalingLag: result.scalingLag,
      cost: result.cost,
      errorRate: result.errorRate,
    });

    metricsToCollect.push(metric);

    // Update live metrics
    if (activeBenchmark) {
      activeBenchmark.liveMetrics.push({
        timestamp: iteration,
        throughput: result.throughput,
        latency: result.latency,
        activeConnections: concurrency,
        queuedRequests: Math.floor(Math.random() * 20),
      });

      // Keep only last 60 data points
      if (activeBenchmark.liveMetrics.length > 60) {
        activeBenchmark.liveMetrics.shift();
      }
    }

    iteration++;
    await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second intervals
  }

  // Calculate aggregate results
  const aggregated = aggregateMetrics(metricsToCollect);

  // Calculate baseline comparison (simulate baseline for comparison)
  const baselineSimulator = getSimulator(provider);
  const baselineResult = baselineSimulator.simulate(concurrency, workloadType, { pooling: false, batching: false, prewarming: false });

  const throughputImprovement = ((aggregated.avgThroughput - baselineResult.throughput) / baselineResult.throughput) * 100;
  const latencyReduction = ((baselineResult.latency - aggregated.avgLatency) / baselineResult.latency) * 100;
  const costEfficiency = aggregated.avgThroughput / (aggregated.avgThroughput * 0.001); // simplified

  // Store result
  const finalResult = await storage.createResult({
    experimentId,
    avgThroughput: aggregated.avgThroughput,
    avgLatency: aggregated.avgLatency,
    p95Latency: aggregated.p95Latency,
    p99Latency: aggregated.p99Latency,
    avgScalingLag: aggregated.avgScalingLag,
    totalCost: aggregated.avgThroughput * 0.001 * (duration / 3600),
    throughputImprovement,
    latencyReduction,
    costEfficiency,
    stability: aggregated.stability,
  });

  // Perform statistical analysis if we have baseline (and current experiment is NOT the baseline)
  const experiments = await storage.getAllExperiments();
  const baselineExp = experiments.find(e => e.provider === provider && e.enhancementStrategy === "baseline");
  
  if (baselineExp && baselineExp.id !== experimentId) {
    const baselineMetrics = await storage.getMetricsByExperiment(baselineExp.id);
    const enhancedMetrics = metricsToCollect;

    if (baselineMetrics.length > 0 && enhancedMetrics.length > 0) {
      const baselineThroughputs = baselineMetrics.map(m => m.throughput);
      const enhancedThroughputs = enhancedMetrics.map(m => m.throughput);

      const testResult = tTest(baselineThroughputs, enhancedThroughputs);
      const effectSize = cohensD(baselineThroughputs, enhancedThroughputs);
      const ci = confidenceInterval(baselineThroughputs, enhancedThroughputs);

      await storage.createStatisticalAnalysis({
        comparisonName: `${provider} - Baseline vs Enhanced`,
        baselineExperimentId: baselineExp.id,
        enhancedExperimentId: experimentId,
        tTestPValue: testResult.pValue,
        anovaPValue: testResult.pValue,
        effectSize,
        confidenceInterval: ci,
        isStatisticallySignificant: testResult.pValue < 0.05 ? 1 : 0,
      });
    }
  }

  // Clear active benchmark
  activeBenchmark = null;
}
