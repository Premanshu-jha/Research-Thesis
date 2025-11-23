import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Cloud Provider Types
export type CloudProvider = "AWS Aurora Serverless v2" | "Azure Cosmos DB" | "Google Firestore";
export type WorkloadType = "read-heavy" | "write-heavy" | "mixed";
export type EnhancementStrategy = "baseline" | "connection-pooling" | "request-batching" | "pre-warming" | "combined";

// Experiment Configuration
export const experiments = pgTable("experiments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  provider: text("provider").notNull(), // CloudProvider
  workloadType: text("workload_type").notNull(), // WorkloadType
  concurrency: integer("concurrency").notNull(), // 100-1000
  duration: integer("duration").notNull(), // seconds
  enhancementStrategy: text("enhancement_strategy").notNull(), // EnhancementStrategy
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertExperimentSchema = createInsertSchema(experiments).omit({
  id: true,
  createdAt: true,
});

export type InsertExperiment = z.infer<typeof insertExperimentSchema>;
export type Experiment = typeof experiments.$inferSelect;

// Performance Metrics
export const performanceMetrics = pgTable("performance_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experimentId: varchar("experiment_id").notNull(),
  timestamp: timestamp("timestamp").notNull(),
  throughput: real("throughput").notNull(), // requests/sec
  latencyAvg: real("latency_avg").notNull(), // ms
  latencyP50: real("latency_p50").notNull(),
  latencyP95: real("latency_p95").notNull(),
  latencyP99: real("latency_p99").notNull(),
  scalingLag: real("scaling_lag").notNull(), // ms
  cost: real("cost").notNull(), // USD
  errorRate: real("error_rate").notNull(), // percentage
});

export const insertPerformanceMetricSchema = createInsertSchema(performanceMetrics).omit({
  id: true,
});

export type InsertPerformanceMetric = z.infer<typeof insertPerformanceMetricSchema>;
export type PerformanceMetric = typeof performanceMetrics.$inferSelect;

// Experiment Results Summary
export const experimentResults = pgTable("experiment_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experimentId: varchar("experiment_id").notNull(),
  avgThroughput: real("avg_throughput").notNull(),
  avgLatency: real("avg_latency").notNull(),
  p95Latency: real("p95_latency").notNull(),
  p99Latency: real("p99_latency").notNull(),
  avgScalingLag: real("avg_scaling_lag").notNull(),
  totalCost: real("total_cost").notNull(),
  throughputImprovement: real("throughput_improvement"), // percentage vs baseline
  latencyReduction: real("latency_reduction"), // percentage vs baseline
  costEfficiency: real("cost_efficiency"), // performance/cost ratio
  stability: real("stability"), // variance coefficient
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertExperimentResultSchema = createInsertSchema(experimentResults).omit({
  id: true,
  createdAt: true,
});

export type InsertExperimentResult = z.infer<typeof insertExperimentResultSchema>;
export type ExperimentResult = typeof experimentResults.$inferSelect;

// Statistical Analysis
export const statisticalAnalysis = pgTable("statistical_analysis", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  comparisonName: text("comparison_name").notNull(),
  baselineExperimentId: varchar("baseline_experiment_id").notNull(),
  enhancedExperimentId: varchar("enhanced_experiment_id").notNull(),
  tTestPValue: real("t_test_p_value"),
  anovaPValue: real("anova_p_value"),
  effectSize: real("effect_size"),
  confidenceInterval: jsonb("confidence_interval"), // [lower, upper]
  isStatisticallySignificant: integer("is_statistically_significant").notNull(), // boolean as 0/1
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertStatisticalAnalysisSchema = createInsertSchema(statisticalAnalysis).omit({
  id: true,
  createdAt: true,
});

export type InsertStatisticalAnalysis = z.infer<typeof insertStatisticalAnalysisSchema>;
export type StatisticalAnalysis = typeof statisticalAnalysis.$inferSelect;

// Thesis Content
export const thesisContent = pgTable("thesis_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chapterNumber: integer("chapter_number").notNull(),
  chapterTitle: text("chapter_title").notNull(),
  content: text("content").notNull(),
  figures: jsonb("figures"), // array of figure objects
  tables: jsonb("tables"), // array of table objects
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertThesisContentSchema = createInsertSchema(thesisContent).omit({
  id: true,
  updatedAt: true,
});

export type InsertThesisContent = z.infer<typeof insertThesisContentSchema>;
export type ThesisContent = typeof thesisContent.$inferSelect;

// Frontend-only types for UI state
export interface BenchmarkConfig {
  provider: CloudProvider;
  workloadType: WorkloadType;
  concurrency: number;
  duration: number;
  enableConnectionPooling: boolean;
  enableBatching: boolean;
  enablePreWarming: boolean;
}

export interface LiveMetrics {
  timestamp: number;
  throughput: number;
  latency: number;
  activeConnections: number;
  queuedRequests: number;
}

export interface ComparisonData {
  provider: CloudProvider;
  baseline: ExperimentResult;
  enhanced: ExperimentResult;
  improvement: {
    throughput: number;
    latency: number;
    cost: number;
    stability: number;
  };
}

export interface ThesisMetadata {
  title: string;
  author: string;
  institution: string;
  degree: string;
  date: string;
  abstract: string;
  acknowledgments: string;
}
