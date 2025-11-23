import type { PerformanceMetric } from "@shared/schema";

// Statistical utility functions
export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

export function standardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squareDiffs = values.map(value => Math.pow(value - avg, 2));
  const avgSquareDiff = mean(squareDiffs);
  return Math.sqrt(avgSquareDiff);
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

export function variance(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  return mean(values.map(v => Math.pow(v - avg, 2)));
}

export function coefficientOfVariation(values: number[]): number {
  const avg = mean(values);
  if (avg === 0) return 0;
  return standardDeviation(values) / avg;
}

// T-test for comparing two samples
export function tTest(sample1: number[], sample2: number[]): {
  tStatistic: number;
  pValue: number;
  degreesOfFreedom: number;
} {
  const n1 = sample1.length;
  const n2 = sample2.length;
  
  if (n1 < 2 || n2 < 2) {
    return { tStatistic: 0, pValue: 1, degreesOfFreedom: 0 };
  }

  const mean1 = mean(sample1);
  const mean2 = mean(sample2);
  const var1 = variance(sample1);
  const var2 = variance(sample2);

  // Pooled standard error
  const pooledStdError = Math.sqrt((var1 / n1) + (var2 / n2));
  
  if (pooledStdError === 0) {
    return { tStatistic: 0, pValue: 1, degreesOfFreedom: n1 + n2 - 2 };
  }

  const tStat = (mean1 - mean2) / pooledStdError;
  const df = n1 + n2 - 2;

  // Approximate p-value using t-distribution
  const pVal = approximatePValue(Math.abs(tStat), df);

  return {
    tStatistic: tStat,
    pValue: pVal,
    degreesOfFreedom: df,
  };
}

// Cohen's d effect size
export function cohensD(sample1: number[], sample2: number[]): number {
  const mean1 = mean(sample1);
  const mean2 = mean(sample2);
  const n1 = sample1.length;
  const n2 = sample2.length;

  if (n1 < 2 || n2 < 2) return 0;

  const var1 = variance(sample1);
  const var2 = variance(sample2);

  // Pooled standard deviation
  const pooledSD = Math.sqrt(((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2));

  if (pooledSD === 0) return 0;

  return (mean1 - mean2) / pooledSD;
}

// Confidence interval for mean difference
export function confidenceInterval(
  sample1: number[],
  sample2: number[],
  confidenceLevel: number = 0.95
): [number, number] {
  const mean1 = mean(sample1);
  const mean2 = mean(sample2);
  const diff = mean1 - mean2;

  const n1 = sample1.length;
  const n2 = sample2.length;

  if (n1 < 2 || n2 < 2) return [0, 0];

  const var1 = variance(sample1);
  const var2 = variance(sample2);
  const se = Math.sqrt((var1 / n1) + (var2 / n2));

  // Approximate critical value for 95% CI (z ≈ 1.96)
  const z = confidenceLevel === 0.95 ? 1.96 : 2.58;
  const margin = z * se;

  return [diff - margin, diff + margin];
}

// Approximate p-value from t-statistic
function approximatePValue(tStat: number, df: number): number {
  // Simplified p-value approximation
  // For large samples, t-distribution approaches normal
  if (df > 30) {
    // Use normal approximation
    return 2 * (1 - normalCDF(Math.abs(tStat)));
  }

  // Very rough approximation for smaller samples
  const p = Math.exp(-0.7 * Math.abs(tStat));
  return Math.min(1, Math.max(0.0001, p));
}

// Normal cumulative distribution function approximation
function normalCDF(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp(-z * z / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  
  return z > 0 ? 1 - prob : prob;
}

// Aggregate metrics from performance data
export function aggregateMetrics(metrics: PerformanceMetric[]): {
  avgThroughput: number;
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  avgScalingLag: number;
  stability: number;
} {
  if (metrics.length === 0) {
    return {
      avgThroughput: 0,
      avgLatency: 0,
      p50Latency: 0,
      p95Latency: 0,
      p99Latency: 0,
      avgScalingLag: 0,
      stability: 0,
    };
  }

  const throughputs = metrics.map(m => m.throughput);
  const latencies = metrics.map(m => m.latencyAvg);
  const scalingLags = metrics.map(m => m.scalingLag);

  return {
    avgThroughput: mean(throughputs),
    avgLatency: mean(latencies),
    p50Latency: percentile(latencies, 50),
    p95Latency: percentile(latencies, 95),
    p99Latency: percentile(latencies, 99),
    avgScalingLag: mean(scalingLags),
    stability: coefficientOfVariation(throughputs),
  };
}
