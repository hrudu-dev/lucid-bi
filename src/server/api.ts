import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { PlannerAgent } from '../agents/planner_agent';
import { NarratorAgent } from '../agents/narrator_agent';
import { KPIEngine } from '../tools/kpi_engine';
import { RCAEngine } from '../tools/rca_engine';
import { ActionWriter } from '../tools/action_writer';
import { AthenaQueryTool } from '../tools/athena_query';
import { DataSource, AnalysisResult } from '../types';

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize services
const plannerAgent = new PlannerAgent();
const narratorAgent = new NarratorAgent();
const kpiEngine = new KPIEngine();
const rcaEngine = new RCAEngine();
const actionWriter = new ActionWriter();
const athenaQuery = new AthenaQueryTool();

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Data sources endpoints
app.get('/api/datasources', async (_req, res) => {
  try {
    const tables = await athenaQuery.listTables();
    const dataSources: DataSource[] = tables.map(table => ({
      id: table,
      name: table,
      type: 'athena' as const,
      connectionString: `athena://${process.env['GLUE_DATABASE']}/${table}`
    }));
    
    res.json({ success: true, data: dataSources });
  } catch (error) {
    console.error('Failed to fetch data sources:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

app.get('/api/datasources/:tableName/schema', async (req, res) => {
  try {
    const { tableName } = req.params;
    const schema = await athenaQuery.getTableSchema(tableName);
    res.json({ success: true, data: schema });
  } catch (error) {
    console.error('Failed to fetch table schema:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Analysis endpoints
app.post('/api/analysis/plan', async (req, res) => {
  try {
    const { dataSources, businessContext } = req.body;
    
    if (!dataSources || !Array.isArray(dataSources)) {
      res.status(400).json({ success: false, error: 'Data sources are required' });
      return;
    }
    
    const plan = await plannerAgent.planAnalysis(dataSources, businessContext || '');
    res.json({ success: true, data: plan });
  } catch (error) {
    console.error('Failed to create analysis plan:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

app.post('/api/analysis/execute', async (req, res) => {
  try {
    const { dataSources, businessContext } = req.body;
    
    // Step 1: Plan the analysis
    const plan = await plannerAgent.planAnalysis(dataSources, businessContext || '');
    
    // Step 2: Calculate KPIs
    const kpiResults = await kpiEngine.calculateKPIs(plan.kpis);
    
    // Step 3: Detect anomalies
    const anomalies = await kpiEngine.detectAnomalies(kpiResults);
    
    // Step 4: Perform root cause analysis
    const rootCauses = await rcaEngine.performBatchRCA(anomalies);
    
    // Step 5: Generate action recommendations
    const recommendations = await actionWriter.generateActionRecommendations(anomalies, rootCauses);
    
    // Step 6: Generate narrative
    const analysisResult: AnalysisResult = {
      kpis: plan.kpis,
      anomalies,
      rootCauses,
      recommendations,
      narrative: '',
      timestamp: new Date()
    };
    
    const insights = await narratorAgent.generateInsightReport(analysisResult);
    analysisResult.narrative = insights.narrative;
    
    // Step 7: Send notifications for critical issues
    const criticalAnomalies = anomalies.filter(a => a.severity === 'critical');
    if (criticalAnomalies.length > 0) {
      await actionWriter.sendNotification(recommendations, criticalAnomalies);
    }
    
    res.json({ 
      success: true, 
      data: {
        ...analysisResult,
        insights
      }
    });
  } catch (error) {
    console.error('Failed to execute analysis:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// KPI endpoints
app.post('/api/kpis/calculate', async (req, res) => {
  try {
    const { kpis } = req.body;
    
    if (!kpis || !Array.isArray(kpis)) {
      res.status(400).json({ success: false, error: 'KPIs array is required' });
      return;
    }
    
    const results = await kpiEngine.calculateKPIs(kpis);
    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Failed to calculate KPIs:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

app.post('/api/kpis/anomalies', async (req, res) => {
  try {
    const { kpiResults } = req.body;
    
    if (!kpiResults || !Array.isArray(kpiResults)) {
      res.status(400).json({ success: false, error: 'KPI results are required' });
      return;
    }
    
    const anomalies = await kpiEngine.detectAnomalies(kpiResults);
    res.json({ success: true, data: anomalies });
  } catch (error) {
    console.error('Failed to detect anomalies:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Root cause analysis endpoints
app.post('/api/rca/analyze', async (req, res) => {
  try {
    const { anomaly } = req.body;
    
    if (!anomaly) {
      res.status(400).json({ success: false, error: 'Anomaly data is required' });
      return;
    }
    
    const rca = await rcaEngine.performRootCauseAnalysis(anomaly);
    res.json({ success: true, data: rca });
  } catch (error) {
    console.error('Failed to perform RCA:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Action recommendations endpoints
app.post('/api/actions/generate', async (req, res) => {
  try {
    const { anomalies, rootCauses } = req.body;
    
    if (!anomalies || !rootCauses) {
      res.status(400).json({ success: false, error: 'Anomalies and root causes are required' });
      return;
    }
    
    const recommendations = await actionWriter.generateActionRecommendations(anomalies, rootCauses);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    console.error('Failed to generate recommendations:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

app.post('/api/actions/plan', async (req, res) => {
  try {
    const { recommendations } = req.body;
    
    if (!recommendations || !Array.isArray(recommendations)) {
      res.status(400).json({ success: false, error: 'Recommendations are required' });
      return;
    }
    
    const actionPlan = await actionWriter.createActionPlan(recommendations);
    res.json({ success: true, data: actionPlan });
  } catch (error) {
    console.error('Failed to create action plan:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Narrative generation endpoints
app.post('/api/narrative/generate', async (req, res) => {
  try {
    const { analysisResult } = req.body;
    
    if (!analysisResult) {
      res.status(400).json({ success: false, error: 'Analysis result is required' });
      return;
    }
    
    const narrative = await narratorAgent.generateNarrative(analysisResult);
    res.json({ success: true, data: { narrative } });
  } catch (error) {
    console.error('Failed to generate narrative:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

app.post('/api/narrative/summary', async (req, res) => {
  try {
    const { analysisResult } = req.body;
    
    if (!analysisResult) {
      res.status(400).json({ success: false, error: 'Analysis result is required' });
      return;
    }
    
    const summary = await narratorAgent.generateExecutiveSummary(analysisResult);
    res.json({ success: true, data: { summary } });
  } catch (error) {
    console.error('Failed to generate summary:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Query endpoints
app.post('/api/query/execute', async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query) {
      res.status(400).json({ success: false, error: 'Query is required' });
      return;
    }
    
    const results = await athenaQuery.executeQuery(query);
    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Failed to execute query:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Error handling middleware
app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error' 
  });
});

// 404 handler
app.use('*', (_req, res) => {
  res.status(404).json({ 
    success: false, 
    error: 'Endpoint not found' 
  });
});

const port = process.env['PORT'] || 3000;

if (process.env['NODE_ENV'] !== 'production') {
  app.listen(port, () => {
    console.log(`LucidBI API server running on port ${port}`);
  });
}

// Lambda handler for serverless deployment
export const handler = (event: any, context: any) => {
  const serverlessExpress = require('@vendia/serverless-express');
  return serverlessExpress({ app })(event, context);
};