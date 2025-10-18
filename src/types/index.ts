export interface DataSource {
  id: string;
  name: string;
  type: 'athena' | 's3' | 'glue';
  connectionString: string;
  schema?: string;
  description?: string;
}

export interface KPI {
  id: string;
  name: string;
  description: string;
  query: string;
  threshold?: {
    min?: number;
    max?: number;
  };
  category: string;
}

export interface Anomaly {
  id: string;
  kpiId: string;
  timestamp: Date;
  actualValue: number;
  expectedValue: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export interface RootCauseAnalysis {
  anomalyId: string;
  causes: Array<{
    factor: string;
    impact: number;
    confidence: number;
    description: string;
  }>;
  recommendations: string[];
}

export interface ActionRecommendation {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  estimatedImpact: string;
  timeframe: string;
}

export interface AnalysisResult {
  kpis: KPI[];
  anomalies: Anomaly[];
  rootCauses: RootCauseAnalysis[];
  recommendations: ActionRecommendation[];
  narrative: string;
  timestamp: Date;
}

export interface BedrockRequest {
  modelId: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface BedrockResponse {
  completion: string;
  stopReason: string;
}