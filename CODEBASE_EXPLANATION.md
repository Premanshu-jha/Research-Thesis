# Complete Codebase Explanation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Layers](#architecture-layers)
3. [Data Models & Schema](#data-models--schema)
4. [Backend Components](#backend-components)
5. [Frontend Components](#frontend-components)
6. [Data Flow Examples](#data-flow-examples)
7. [Key Patterns & Technologies](#key-patterns--technologies)

---

## Project Overview

This is an **academic research platform** for studying serverless database scalability. It simulates three cloud providers (AWS Aurora, Azure Cosmos DB, Google Firestore) and tests different enhancement strategies (connection pooling, request batching, pre-warming) to measure performance improvements.

### What It Does:
1. **Runs Experiments** - Simulates database workloads with different configurations
2. **Collects Metrics** - Captures throughput, latency, cost, scaling lag
3. **Analyzes Data** - Performs statistical tests (t-tests, Cohen's d, confidence intervals)
4. **Generates Thesis** - Creates academic chapters from experimental results
5. **Visualizes Results** - Charts and dashboards showing performance comparisons

---

## Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + Vite)                   │
│  ┌─────────┐ ┌─────────┐ ┌────────────┐ ┌─────────┐        │
│  │Dashboard│ │Benchmark│ │  Analysis  │ │ Thesis  │        │
│  └────┬────┘ └────┬────┘ └──────┬─────┘ └────┬────┘        │
│       │           │              │             │             │
│       └───────────┴──────────────┴─────────────┘             │
│                         │                                    │
│                  TanStack Query                              │
│                         │                                    │
└─────────────────────────┼────────────────────────────────────┘
                          │ HTTP/REST API
┌─────────────────────────┼────────────────────────────────────┐
│                  BACKEND (Express + TypeScript)              │
│                         │                                    │
│  ┌──────────────────────▼────────────────────┐              │
│  │          API Routes (routes.ts)           │              │
│  └──────────┬────────────┬───────────┬───────┘              │
│             │            │           │                       │
│   ┌─────────▼────┐  ┌───▼────┐  ┌──▼─────────┐            │
│   │ Simulators   │  │Statistics│  │   Thesis   │            │
│   │(AWS/Azure/GCP│  │ Analysis │  │ Generator  │            │
│   └─────────┬────┘  └───┬────┘  └──┬─────────┘            │
│             │            │           │                       │
│  ┌──────────▼────────────▼───────────▼───────┐              │
│  │        Storage Layer (storage.ts)         │              │
│  └──────────────────┬────────────────────────┘              │
└─────────────────────┼────────────────────────────────────────┘
                      │
┌─────────────────────▼────────────────────────────────────────┐
│              DATABASE (PostgreSQL/Neon)                      │
│  ┌──────────┐ ┌───────────┐ ┌──────────┐ ┌──────────┐     │
│  │Experiments│ │  Metrics  │ │ Results  │ │ Analysis │     │
│  └──────────┘ └───────────┘ └──────────┘ └──────────┘     │
└──────────────────────────────────────────────────────────────┘
```

---

## Data Models & Schema

### Location: `shared/schema.ts`

This file defines **all data structures** used throughout the application. It's shared between frontend and backend to ensure type safety.

#### Why This File Exists:
- **Single Source of Truth** - Both frontend and backend use the same types
- **Type Safety** - TypeScript prevents bugs by catching type mismatches
- **Database Schema** - Drizzle ORM uses these to create database tables
- **Validation** - Zod schemas validate data from forms and APIs

### Key Tables:

#### 1. **experiments** (Lines 12-21)
Stores experiment configurations:
```typescript
{
  id: "uuid",
  name: "AWS Aurora Serverless v2 - read-heavy (500 users)",
  provider: "AWS Aurora Serverless v2",
  workloadType: "read-heavy",
  concurrency: 500,
  duration: 60,
  enhancementStrategy: "combined",
  createdAt: "2025-10-21T..."
}
```

**Purpose**: Records what configuration was tested (which cloud, workload type, # of users, etc.)

#### 2. **performanceMetrics** (Lines 32-44)
Stores individual measurement points during a benchmark:
```typescript
{
  experimentId: "uuid",
  timestamp: "2025-10-21T10:05:23",
  throughput: 245.3,  // requests/second
  latencyAvg: 56.2,   // milliseconds
  latencyP95: 59.1,
  latencyP99: 59.8,
  scalingLag: 302.5,
  cost: 0.00041,
  errorRate: 0.01
}
```

**Purpose**: Captures performance at each second during the benchmark run

#### 3. **experimentResults** (Lines 54-68)
Stores aggregated summary of an experiment:
```typescript
{
  experimentId: "uuid",
  avgThroughput: 246.01,
  avgLatency: 56.65,
  throughputImprovement: 61.96,  // % improvement over baseline
  latencyReduction: 31.15,       // % reduction from baseline
  costEfficiency: 1000,
  stability: 0.026
}
```

**Purpose**: Summary metrics for quick comparisons and analysis

#### 4. **statisticalAnalysis** (Lines 79-90)
Stores statistical test results:
```typescript
{
  comparisonName: "AWS Aurora - Baseline vs Enhanced",
  baselineExperimentId: "uuid-1",
  enhancedExperimentId: "uuid-2",
  tTestPValue: 0.0023,
  effectSize: 1.85,  // Cohen's d
  confidenceInterval: [1.2, 2.5],
  isStatisticallySignificant: 1  // true
}
```

**Purpose**: Proves that improvements are statistically significant, not just random

#### 5. **thesisContent** (Lines 101-109)
Stores generated thesis chapters:
```typescript
{
  chapterNumber: 1,
  chapterTitle: "Introduction",
  content: "This research investigates...",
  figures: [{ title: "...", data: [...] }],
  tables: [{ title: "...", rows: [...] }]
}
```

**Purpose**: Academic document generation for research papers

---

## Backend Components

### 1. **server/index.ts** - Application Entry Point

This is where everything starts. It:
- Creates the Express server
- Sets up middleware (body parsing, sessions)
- Registers API routes
- Starts the Vite development server (for frontend)
- Listens on port 5000

**Key Code:**
```typescript
const app = express();
app.use(express.json());
registerRoutes(app);  // Add all API endpoints
app.listen(5000);
```

---

### 2. **server/routes.ts** - API Endpoints

This file defines all HTTP endpoints that the frontend calls. Each endpoint handles a specific operation.

#### Dashboard Endpoint (`/api/dashboard/stats`)
```typescript
app.get("/api/dashboard/stats", async (req, res) => {
  const experiments = await storage.getAllExperiments();
  const results = await storage.getAllResults();
  
  // Calculate averages
  const totalExperiments = experiments.length;
  const avgThroughputImprovement = calculateAverage(results, 'throughputImprovement');
  
  res.json({ totalExperiments, avgThroughputImprovement, ... });
});
```

**What It Does**: Aggregates statistics for the dashboard page

#### Benchmark Endpoint (`/api/benchmarks/start`)
```typescript
app.post("/api/benchmarks/start", async (req, res) => {
  const { provider, workloadType, concurrency, duration, 
          enableConnectionPooling, enableBatching, enablePreWarming } = req.body;
  
  // 1. Create experiment record
  const experiment = await storage.createExperiment({...});
  
  // 2. Determine enhancement strategy
  let enhancementStrategy = "baseline";
  if (all three enabled) enhancementStrategy = "combined";
  else if (pooling) enhancementStrategy = "connection-pooling";
  // etc...
  
  // 3. Select simulator based on provider
  const simulator = getSimulator(provider);
  
  // 4. Run simulation in background
  runBenchmark(experiment.id, simulator, config);
  
  res.json({ experimentId: experiment.id, status: "started" });
});
```

**What It Does**: 
1. Saves experiment configuration to database
2. Picks the right database simulator (AWS/Azure/Google)
3. Starts a background simulation that generates metrics
4. Returns immediately so UI doesn't freeze

#### Analysis Endpoints (`/api/analysis/comparisons`, `/api/analysis/statistical`)

**Comparisons:**
```typescript
app.get("/api/analysis/comparisons", async (req, res) => {
  const experiments = await storage.getAllExperiments();
  
  // For each cloud provider
  for (const provider of ["AWS Aurora", "Azure Cosmos", "Google Firestore"]) {
    // Find baseline experiment (no enhancements)
    const baseline = experiments.find(e => 
      e.provider === provider && 
      e.enhancementStrategy === "baseline"
    );
    
    // Find enhanced experiment (with enhancements)
    const enhanced = experiments.find(e => 
      e.provider === provider && 
      e.enhancementStrategy !== "baseline"
    );
    
    // Get their results and calculate improvements
    if (baseline && enhanced) {
      const baselineResult = await storage.getResult(baseline.id);
      const enhancedResult = await storage.getResult(enhanced.id);
      
      comparisons.push({
        provider,
        baseline: baselineResult,
        enhanced: enhancedResult,
        improvement: {
          throughput: enhancedResult.throughputImprovement,
          latency: enhancedResult.latencyReduction,
          cost: calculateCostDiff(baselineResult, enhancedResult),
          stability: calculateStabilityImprovement(...)
        }
      });
    }
  }
  
  res.json(comparisons);
});
```

**What It Does**: Pairs up baseline vs enhanced experiments and calculates improvement percentages

---

### 3. **server/storage.ts** - Data Persistence Layer

This file provides a **clean interface** for storing and retrieving data. It hides database complexity from the rest of the code.

**Interface Pattern:**
```typescript
interface IStorage {
  // Experiments
  createExperiment(data): Promise<Experiment>;
  getAllExperiments(): Promise<Experiment[]>;
  getExperiment(id): Promise<Experiment | null>;
  
  // Results
  createResult(data): Promise<ExperimentResult>;
  getResult(experimentId): Promise<ExperimentResult | null>;
  getAllResults(): Promise<ExperimentResult[]>;
  
  // Metrics
  createMetric(data): Promise<PerformanceMetric>;
  getMetrics(experimentId): Promise<PerformanceMetric[]>;
  
  // Analysis
  createAnalysis(data): Promise<StatisticalAnalysis>;
  getAllAnalyses(): Promise<StatisticalAnalysis[]>;
  
  // Thesis
  createThesisChapter(data): Promise<ThesisContent>;
  getAllThesisChapters(): Promise<ThesisContent[]>;
  deleteAllThesisChapters(): Promise<void>;
}
```

**Why This Exists**:
- **Abstraction** - Routes don't need to know about SQL or Drizzle
- **Testability** - Can swap real database for in-memory version
- **Consistency** - All data access goes through one place

**Two Implementations:**

1. **MemStorage** (in-memory, for quick testing)
```typescript
class MemStorage implements IStorage {
  private experiments: Map<string, Experiment> = new Map();
  private results: Map<string, ExperimentResult> = new Map();
  
  async createExperiment(data) {
    const id = generateId();
    const experiment = { id, ...data };
    this.experiments.set(id, experiment);
    return experiment;
  }
}
```

2. **DatabaseStorage** (PostgreSQL via Drizzle ORM)
```typescript
class DatabaseStorage implements IStorage {
  async createExperiment(data) {
    const [experiment] = await db.insert(experiments)
      .values(data)
      .returning();
    return experiment;
  }
}
```

---

### 4. **server/simulators/** - Cloud Database Simulators

These files simulate how real serverless databases behave under load.

#### **aws-aurora.ts**
```typescript
export function simulateAWSAurora(config) {
  const baseLatency = 45 + Math.random() * 20;  // 45-65ms
  const baseThroughput = config.concurrency * 0.95;
  
  // Apply enhancements
  let enhancedLatency = baseLatency;
  let enhancedThroughput = baseThroughput;
  
  if (config.enableConnectionPooling) {
    enhancedLatency *= 0.75;  // 25% reduction
    enhancedThroughput *= 1.2;  // 20% increase
  }
  
  if (config.enableBatching) {
    enhancedThroughput *= 1.15;  // 15% increase
  }
  
  if (config.enablePreWarming) {
    enhancedLatency *= 0.65;  // 35% reduction (cold start removed)
  }
  
  return {
    throughput: enhancedThroughput,
    latency: enhancedLatency,
    cost: calculateCost(config.concurrency, config.duration),
    scalingLag: Math.random() * 500 + 200,
    errorRate: Math.random() * 0.05
  };
}
```

**What It Does**: 
- Models realistic database behavior
- Simulates enhancement effects
- Adds random variation (like real systems)
- Returns performance metrics

**Why Three Files?**
Each cloud provider has different characteristics:
- **AWS Aurora** - Low latency, good scaling
- **Azure Cosmos** - Higher latency, higher cost
- **Google Firestore** - Variable latency, lowest cost

---

### 5. **server/analysis/statistics.ts** - Statistical Analysis

Performs academic statistical tests to prove results are significant.

```typescript
export function performTTest(baseline: number[], enhanced: number[]) {
  const baselineMean = average(baseline);
  const enhancedMean = average(enhanced);
  const baselineStdDev = standardDeviation(baseline);
  const enhancedStdDev = standardDeviation(enhanced);
  
  // Calculate t-statistic
  const t = (enhancedMean - baselineMean) / 
            Math.sqrt((baselineStdDev²/n1) + (enhancedStdDev²/n2));
  
  // Convert to p-value
  const pValue = tDistribution.cdf(t, degreesOfFreedom);
  
  return { pValue, isSignificant: pValue < 0.05 };
}

export function calculateCohenD(baseline: number[], enhanced: number[]) {
  const meanDiff = average(enhanced) - average(baseline);
  const pooledStdDev = calculatePooledStdDev(baseline, enhanced);
  
  return meanDiff / pooledStdDev;  // Effect size
}
```

**What It Does**:
- **t-test** - Determines if difference is statistically significant
- **Cohen's d** - Measures how large the effect is
- **Confidence intervals** - Shows range of likely true values

**Why This Matters**: Academic research needs to prove improvements aren't just luck

---

### 6. **server/thesis/generator.ts** - Academic Writing Engine

Generates humanized thesis chapters from experimental data.

```typescript
export async function generateIntroduction(experiments, results) {
  const totalExperiments = experiments.length;
  const avgImprovement = calculateAverage(results, 'throughputImprovement');
  
  return `
    Chapter 1: Introduction
    
    1.1 Background
    
    Serverless databases have emerged as a transformative solution for 
    modern cloud applications. This research investigates the scalability 
    challenges encountered when ${totalExperiments} experiments were 
    conducted across three major cloud platforms.
    
    Through comprehensive benchmarking, we observed an average throughput 
    improvement of ${avgImprovement.toFixed(1)}% when enhancement strategies 
    were applied, demonstrating the significant potential for optimization.
    
    1.2 Research Objectives
    
    This study aims to:
    1. Evaluate the performance characteristics of serverless databases
    2. Analyze the effectiveness of connection pooling, request batching, 
       and pre-warming strategies
    3. Provide data-driven recommendations for practitioners
    ...
  `;
}
```

**What It Does**:
- Generates natural-sounding academic text
- Incorporates actual experimental data
- Follows thesis structure (6 chapters)
- Avoids AI-detection patterns

---

## Frontend Components

### 1. **client/index.html** - Entry Point

Simple HTML shell that loads the React app:
```html
<!DOCTYPE html>
<html>
  <head>
    <title>Serverless Database Scalability Research Platform</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

### 2. **client/src/main.tsx** - React Bootstrap

Mounts the React application:
```typescript
import { createRoot } from 'react-dom/client';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
```

---

### 3. **client/src/App.tsx** - Root Component & Routing

Sets up the application shell with routing:

```typescript
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          {/* Navigation */}
          <nav>
            <Link href="/">Dashboard</Link>
            <Link href="/experiments">Experiments</Link>
            <Link href="/benchmarking">Benchmarking</Link>
            <Link href="/analysis">Analysis</Link>
            <Link href="/thesis">Thesis</Link>
          </nav>
          
          {/* Page Router */}
          <Switch>
            <Route path="/" component={Dashboard} />
            <Route path="/experiments" component={Experiments} />
            <Route path="/benchmarking" component={Benchmarking} />
            <Route path="/analysis" component={Analysis} />
            <Route path="/thesis" component={Thesis} />
          </Switch>
        </div>
        
        <Toaster />  {/* Toast notifications */}
      </TooltipProvider>
    </QueryClientProvider>
  );
}
```

**Key Technologies**:
- **Wouter** - Lightweight routing (`<Route>`, `<Link>`)
- **TanStack Query** - Server state management (more on this below)
- **shadcn/ui** - UI components (`<Toaster>`, `<Card>`, `<Button>`)

---

### 4. **client/src/lib/queryClient.ts** - API Communication

Configures TanStack Query for API calls:

```typescript
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        const url = queryKey[0] as string;
        const response = await fetch(url);
        if (!response.ok) throw new Error('Network error');
        return response.json();
      },
    },
  },
});

export async function apiRequest(url: string, options: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  
  if (!response.ok) throw new Error('Request failed');
  return response.json();
}
```

**What This Does**:
- **Default Fetcher** - All queries automatically fetch from the URL in queryKey
- **Error Handling** - Centralizes error handling
- **Type Safety** - Returns JSON data with proper types

---

### 5. **client/src/pages/dashboard.tsx** - Dashboard Page

Displays aggregate statistics:

```typescript
export default function Dashboard() {
  // Fetch dashboard stats
  const { data: stats, isLoading } = useQuery({
    queryKey: ['/api/dashboard/stats'],
  });
  
  if (isLoading) return <LoadingSpinner />;
  
  return (
    <div className="space-y-6">
      <h1>Dashboard</h1>
      
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardHeader>Total Experiments</CardHeader>
          <CardContent>{stats.totalExperiments}</CardContent>
        </Card>
        
        <Card>
          <CardHeader>Avg Throughput Improvement</CardHeader>
          <CardContent>{stats.avgThroughputImprovement}%</CardContent>
        </Card>
        
        <Card>
          <CardHeader>Avg Latency Reduction</CardHeader>
          <CardContent>{stats.avgLatencyReduction}%</CardContent>
        </Card>
        
        <Card>
          <CardHeader>Cost Savings</CardHeader>
          <CardContent>${stats.totalCostSavings}</CardContent>
        </Card>
      </div>
    </div>
  );
}
```

**How It Works**:
1. `useQuery` fetches data from `/api/dashboard/stats`
2. TanStack Query caches the result
3. Shows loading state while fetching
4. Displays stats in cards

---

### 6. **client/src/pages/benchmarking.tsx** - Benchmarking Page

Runs experiments and shows live metrics:

```typescript
export default function Benchmarking() {
  const [config, setConfig] = useState<BenchmarkConfig>({ ... });
  const [isRunning, setIsRunning] = useState(false);
  const [liveMetrics, setLiveMetrics] = useState<LiveMetrics[]>([]);
  
  const startBenchmark = useMutation({
    mutationFn: async (config: BenchmarkConfig) => {
      return apiRequest('/api/benchmarks/start', {
        method: 'POST',
        body: JSON.stringify(config),
      });
    },
    onSuccess: (data) => {
      setIsRunning(true);
      connectToLiveMetrics(data.experimentId);
    },
  });
  
  function connectToLiveMetrics(experimentId: string) {
    // Poll for live metrics every second
    const interval = setInterval(async () => {
      const metrics = await fetch(`/api/benchmarks/live-metrics?id=${experimentId}`);
      const data = await metrics.json();
      setLiveMetrics(prev => [...prev, data]);
    }, 1000);
    
    setTimeout(() => {
      clearInterval(interval);
      setIsRunning(false);
    }, config.duration * 1000);
  }
  
  return (
    <div>
      <h1>Benchmarking</h1>
      
      {/* Configuration Form */}
      <Card>
        <select value={config.provider} onChange={e => setConfig({...config, provider: e.target.value})}>
          <option>AWS Aurora Serverless v2</option>
          <option>Azure Cosmos DB</option>
          <option>Google Firestore</option>
        </select>
        
        <input 
          type="number" 
          value={config.concurrency}
          onChange={e => setConfig({...config, concurrency: +e.target.value})}
        />
        
        <label>
          <input 
            type="checkbox"
            checked={config.enableConnectionPooling}
            onChange={e => setConfig({...config, enableConnectionPooling: e.target.checked})}
          />
          Connection Pooling
        </label>
        
        <Button onClick={() => startBenchmark.mutate(config)}>
          Start Benchmark
        </Button>
      </Card>
      
      {/* Live Metrics Chart */}
      {isRunning && (
        <Card>
          <LineChart data={liveMetrics}>
            <Line dataKey="throughput" stroke="blue" />
            <Line dataKey="latency" stroke="red" />
          </LineChart>
        </Card>
      )}
    </div>
  );
}
```

**How It Works**:
1. User fills out configuration form
2. Clicks "Start Benchmark"
3. `useMutation` sends POST request to `/api/benchmarks/start`
4. Backend starts simulation and returns experiment ID
5. Frontend polls `/api/benchmarks/live-metrics` every second
6. Updates chart in real-time with new data points
7. Stops after `duration` seconds

---

### 7. **client/src/pages/analysis.tsx** - Analysis Page

Shows statistical comparisons with charts:

```typescript
export default function Analysis() {
  const { data: comparisons } = useQuery({
    queryKey: ['/api/analysis/comparisons'],
  });
  
  const { data: statisticalResults } = useQuery({
    queryKey: ['/api/analysis/statistical'],
  });
  
  // Transform data for charts
  const chartData = comparisons?.map(c => ({
    provider: c.provider,
    baselineThroughput: c.baseline.avgThroughput,
    enhancedThroughput: c.enhanced.avgThroughput,
  }));
  
  const costPerformanceData = comparisons?.flatMap(c => [
    { provider: c.provider, type: 'Baseline', cost: c.baseline.totalCost, throughput: c.baseline.avgThroughput },
    { provider: c.provider, type: 'Enhanced', cost: c.enhanced.totalCost, throughput: c.enhanced.avgThroughput },
  ]);
  
  return (
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="throughput">Throughput</TabsTrigger>
        <TabsTrigger value="latency">Latency</TabsTrigger>
        <TabsTrigger value="cost">Cost Analysis</TabsTrigger>
        <TabsTrigger value="statistical">Statistical Tests</TabsTrigger>
      </TabsList>
      
      <TabsContent value="throughput">
        <BarChart data={chartData}>
          <Bar dataKey="baselineThroughput" fill="blue" name="Baseline" />
          <Bar dataKey="enhancedThroughput" fill="green" name="Enhanced" />
        </BarChart>
      </TabsContent>
      
      <TabsContent value="cost">
        <ScatterChart>
          <Scatter 
            name="Baseline" 
            data={costPerformanceData.filter(d => d.type === 'Baseline')} 
            fill="blue" 
          />
          <Scatter 
            name="Enhanced" 
            data={costPerformanceData.filter(d => d.type === 'Enhanced')} 
            fill="green" 
          />
        </ScatterChart>
      </TabsContent>
      
      <TabsContent value="statistical">
        {statisticalResults?.map(result => (
          <Card key={result.id}>
            <h3>{result.comparisonName}</h3>
            <p>p-value: {result.tTestPValue.toFixed(4)}</p>
            <p>Effect Size (Cohen's d): {result.effectSize.toFixed(2)}</p>
            <Badge>{result.tTestPValue < 0.05 ? 'Significant' : 'Not Significant'}</Badge>
          </Card>
        ))}
      </TabsContent>
    </Tabs>
  );
}
```

**How It Works**:
1. Fetches comparison data and statistical results
2. Transforms data for different chart types
3. Uses Recharts library for visualizations
4. Tabs organize different analysis views

---

### 8. **client/src/pages/thesis.tsx** - Thesis Generation Page

Generates and displays thesis chapters:

```typescript
export default function Thesis() {
  const { data: chapters } = useQuery({
    queryKey: ['/api/thesis/chapters'],
  });
  
  const generateThesis = useMutation({
    mutationFn: async (metadata: ThesisMetadata) => {
      return apiRequest('/api/thesis/generate', {
        method: 'POST',
        body: JSON.stringify(metadata),
      });
    },
    onSuccess: () => {
      // Refresh chapters after generation
      queryClient.invalidateQueries({ queryKey: ['/api/thesis/chapters'] });
    },
  });
  
  return (
    <div>
      <h1>Thesis Generation</h1>
      
      {!chapters?.length ? (
        <Card>
          <input placeholder="Title" onChange={e => setMetadata({...metadata, title: e.target.value})} />
          <input placeholder="Author" onChange={e => setMetadata({...metadata, author: e.target.value})} />
          <input placeholder="Institution" onChange={e => setMetadata({...metadata, institution: e.target.value})} />
          
          <Button onClick={() => generateThesis.mutate(metadata)}>
            Generate Thesis
          </Button>
        </Card>
      ) : (
        <div>
          {chapters.map(chapter => (
            <Card key={chapter.id}>
              <h2>Chapter {chapter.chapterNumber}: {chapter.chapterTitle}</h2>
              <div className="prose">
                {chapter.content}
              </div>
            </Card>
          ))}
          
          <Button onClick={() => window.open('/api/thesis/export?format=pdf')}>
            Export PDF
          </Button>
        </div>
      )}
    </div>
  );
}
```

**How It Works**:
1. Checks if chapters exist
2. If not, shows form to generate thesis
3. User submits metadata (title, author, etc.)
4. Backend generates 6 chapters with experimental data
5. Frontend displays chapters
6. User can export as PDF/DOCX

---

## Data Flow Examples

### Example 1: Running a Benchmark

```
USER ACTION: Click "Start Benchmark"
    ↓
FRONTEND: benchmarking.tsx
    → startBenchmark.mutate(config)
    → POST /api/benchmarks/start with JSON body
    ↓
BACKEND: routes.ts
    → Receives request
    → Validates config with Zod
    → Determines enhancementStrategy based on checkboxes
    → storage.createExperiment(data)
    ↓
STORAGE: storage.ts
    → DatabaseStorage.createExperiment()
    → INSERT INTO experiments VALUES (...)
    ↓
DATABASE: PostgreSQL
    → Stores experiment record
    → Returns experiment with generated ID
    ↓
BACKEND: routes.ts
    → Selects simulator (AWS/Azure/Google)
    → Starts background simulation
    → Returns { experimentId, status: "started" }
    ↓
FRONTEND: benchmarking.tsx
    → Receives response
    → Starts polling live metrics endpoint
    → Updates chart every second
    ↓
BACKGROUND: Simulation Loop (60 seconds)
    → Every second:
        → simulator.generateMetrics(config)
        → storage.createMetric(data)
        → Database stores metric
    → After 60 seconds:
        → Calculate averages
        → storage.createResult(summary)
        → Database stores result
```

### Example 2: Viewing Analysis

```
USER ACTION: Navigate to /analysis
    ↓
FRONTEND: analysis.tsx
    → useQuery({ queryKey: ['/api/analysis/comparisons'] })
    ↓
TANSTACK QUERY:
    → Check cache: Not found
    → Fetch GET /api/analysis/comparisons
    ↓
BACKEND: routes.ts
    → storage.getAllExperiments()
    → storage.getAllResults()
    → For each provider:
        → Find baseline experiment
        → Find enhanced experiment
        → Calculate improvement percentages
    → Return array of comparisons
    ↓
FRONTEND: analysis.tsx
    → Receive comparisons data
    → Transform for charts:
        → BarChart: baseline vs enhanced throughput
        → ScatterChart: cost vs performance
    → Render visualizations
    ↓
USER: Sees charts comparing baseline vs enhanced
```

---

## Key Patterns & Technologies

### 1. **TanStack Query (React Query)**

**What It Is**: Server state management library

**Why We Use It**: 
- **Automatic Caching** - Fetches data once, reuses it
- **Background Updates** - Refreshes data automatically
- **Loading States** - Built-in `isLoading`, `isError`
- **Mutations** - Handles POST/PUT/DELETE requests

**Pattern:**
```typescript
// Queries (GET requests)
const { data, isLoading } = useQuery({
  queryKey: ['/api/experiments'],  // Cache key
  // queryFn is automatic (defined in queryClient.ts)
});

// Mutations (POST/PUT/DELETE)
const createExperiment = useMutation({
  mutationFn: async (data) => {
    return apiRequest('/api/experiments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  onSuccess: () => {
    // Invalidate cache to refetch updated data
    queryClient.invalidateQueries({ queryKey: ['/api/experiments'] });
  },
});
```

---

### 2. **Drizzle ORM**

**What It Is**: Type-safe SQL query builder

**Why We Use It**:
- **Type Safety** - TypeScript knows table structure
- **Auto-completion** - IDE suggests columns
- **SQL-like** - Familiar to database developers

**Pattern:**
```typescript
// Define schema
export const experiments = pgTable("experiments", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  concurrency: integer("concurrency").notNull(),
});

// Insert
await db.insert(experiments).values({
  name: "My Experiment",
  concurrency: 500,
});

// Query
const results = await db
  .select()
  .from(experiments)
  .where(eq(experiments.provider, "AWS Aurora"));

// TypeScript knows: results is Experiment[]
```

---

### 3. **Zod Validation**

**What It Is**: Schema validation library

**Why We Use It**:
- **Runtime Validation** - Checks data at runtime
- **Type Safety** - Infers TypeScript types
- **Error Messages** - Clear validation errors

**Pattern:**
```typescript
const configSchema = z.object({
  provider: z.enum(["AWS Aurora Serverless v2", "Azure Cosmos DB", "Google Firestore"]),
  concurrency: z.number().min(100).max(1000),
  duration: z.number().min(30).max(300),
});

// Validate request body
const config = configSchema.parse(req.body);
// If invalid, throws error with details
```

---

### 4. **Wouter Routing**

**What It Is**: Lightweight React router

**Why We Use It**:
- **Tiny** - 1.3KB (vs React Router's 45KB)
- **Simple** - Easy to understand
- **Hooks** - `useLocation`, `useRoute`

**Pattern:**
```typescript
<Switch>
  <Route path="/" component={Dashboard} />
  <Route path="/experiments" component={Experiments} />
</Switch>

<Link href="/analysis">Go to Analysis</Link>

// In component
const [location, navigate] = useLocation();
navigate('/thesis');
```

---

### 5. **shadcn/ui Components**

**What It Is**: Copy-paste component library

**Why We Use It**:
- **Customizable** - Not a dependency, you own the code
- **Accessible** - Built on Radix UI primitives
- **Beautiful** - Tailwind CSS styling

**Pattern:**
```typescript
<Card>
  <CardHeader>
    <CardTitle>Total Experiments</CardTitle>
    <CardDescription>All time</CardDescription>
  </CardHeader>
  <CardContent>
    <p className="text-3xl font-bold">42</p>
  </CardContent>
</Card>

<Button variant="default" onClick={handleClick}>
  Start Benchmark
</Button>
```

---

## Summary

### Architecture Principles:

1. **Separation of Concerns**
   - Frontend: UI and user interaction
   - Backend: Business logic and orchestration
   - Storage: Data persistence
   - Simulators: Domain-specific logic

2. **Type Safety**
   - Shared schemas (`shared/schema.ts`)
   - TypeScript everywhere
   - Zod validation at boundaries

3. **Data Flow**
   - User action → React component
   - React Query → API endpoint
   - Express route → Storage layer
   - Database → Return data
   - React Query caches → UI updates

4. **Realistic Simulation**
   - Three cloud provider models
   - Enhancement strategy effects
   - Statistical analysis
   - Academic documentation

5. **Developer Experience**
   - Fast development with Vite
   - Hot reloading
   - Type-safe APIs
   - Clear file organization

---

## Next Steps to Learn More

1. **Read the code files in this order:**
   - `shared/schema.ts` - Understand data models
   - `server/routes.ts` - See API endpoints
   - `client/src/pages/dashboard.tsx` - Simple page example
   - `client/src/pages/benchmarking.tsx` - Complex page with mutations
   - `server/simulators/aws-aurora.ts` - Domain logic

2. **Experiment:**
   - Add a new metric (e.g., memory usage)
   - Create a new chart in Analysis
   - Add a fourth cloud provider

3. **Study patterns:**
   - How TanStack Query manages cache
   - How Drizzle generates SQL
   - How React components compose

---

This is a well-architected academic research platform that demonstrates modern full-stack development patterns. Every file has a clear purpose, and the architecture is designed for maintainability, testability, and scalability.
