import { 
  type Experiment, type InsertExperiment,
  type PerformanceMetric, type InsertPerformanceMetric,
  type ExperimentResult, type InsertExperimentResult,
  type StatisticalAnalysis, type InsertStatisticalAnalysis,
  type ThesisContent, type InsertThesisContent,
  experiments, performanceMetrics, experimentResults, statisticalAnalysis, thesisContent,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Experiments
  getExperiment(id: string): Promise<Experiment | undefined>;
  getAllExperiments(): Promise<Experiment[]>;
  createExperiment(experiment: InsertExperiment): Promise<Experiment>;
  
  // Performance Metrics
  getMetricsByExperiment(experimentId: string): Promise<PerformanceMetric[]>;
  createMetric(metric: InsertPerformanceMetric): Promise<PerformanceMetric>;
  
  // Experiment Results
  getResult(experimentId: string): Promise<ExperimentResult | undefined>;
  createResult(result: InsertExperimentResult): Promise<ExperimentResult>;
  getAllResults(): Promise<ExperimentResult[]>;
  
  // Statistical Analysis
  getStatisticalAnalyses(): Promise<StatisticalAnalysis[]>;
  createStatisticalAnalysis(analysis: InsertStatisticalAnalysis): Promise<StatisticalAnalysis>;
  
  // Thesis Content
  getThesisChapters(): Promise<ThesisContent[]>;
  createThesisChapter(chapter: InsertThesisContent): Promise<ThesisContent>;
  updateThesisChapter(id: string, content: string): Promise<ThesisContent | undefined>;
  clearThesisContent(): Promise<void>;
}

// Removed MemStorage - now using DatabaseStorage with PostgreSQL

// Database-backed storage implementation using blueprint:javascript_database
export class DatabaseStorage implements IStorage {
  // Experiments
  async getExperiment(id: string): Promise<Experiment | undefined> {
    const [experiment] = await db.select().from(experiments).where(eq(experiments.id, id));
    return experiment || undefined;
  }

  async getAllExperiments(): Promise<Experiment[]> {
    return await db.select().from(experiments).orderBy(desc(experiments.createdAt));
  }

  async createExperiment(insertExperiment: InsertExperiment): Promise<Experiment> {
    const [experiment] = await db.insert(experiments).values(insertExperiment).returning();
    return experiment;
  }

  // Performance Metrics
  async getMetricsByExperiment(experimentId: string): Promise<PerformanceMetric[]> {
    return await db.select().from(performanceMetrics)
      .where(eq(performanceMetrics.experimentId, experimentId))
      .orderBy(performanceMetrics.timestamp);
  }

  async createMetric(insertMetric: InsertPerformanceMetric): Promise<PerformanceMetric> {
    const [metric] = await db.insert(performanceMetrics).values(insertMetric).returning();
    return metric;
  }

  // Experiment Results
  async getResult(experimentId: string): Promise<ExperimentResult | undefined> {
    const [result] = await db.select().from(experimentResults)
      .where(eq(experimentResults.experimentId, experimentId));
    return result || undefined;
  }

  async createResult(insertResult: InsertExperimentResult): Promise<ExperimentResult> {
    const [result] = await db.insert(experimentResults).values(insertResult).returning();
    return result;
  }

  async getAllResults(): Promise<ExperimentResult[]> {
    return await db.select().from(experimentResults);
  }

  // Statistical Analysis
  async getStatisticalAnalyses(): Promise<StatisticalAnalysis[]> {
    return await db.select().from(statisticalAnalysis);
  }

  async createStatisticalAnalysis(insertAnalysis: InsertStatisticalAnalysis): Promise<StatisticalAnalysis> {
    const [analysis] = await db.insert(statisticalAnalysis).values(insertAnalysis).returning();
    return analysis;
  }

  // Thesis Content
  async getThesisChapters(): Promise<ThesisContent[]> {
    return await db.select().from(thesisContent).orderBy(thesisContent.chapterNumber);
  }

  async createThesisChapter(insertChapter: InsertThesisContent): Promise<ThesisContent> {
    const [chapter] = await db.insert(thesisContent).values(insertChapter).returning();
    return chapter;
  }

  async updateThesisChapter(id: string, content: string): Promise<ThesisContent | undefined> {
    const [chapter] = await db.update(thesisContent)
      .set({ content, updatedAt: new Date() })
      .where(eq(thesisContent.id, id))
      .returning();
    return chapter || undefined;
  }

  async clearThesisContent(): Promise<void> {
    await db.delete(thesisContent);
  }
}

export const storage = new DatabaseStorage();
