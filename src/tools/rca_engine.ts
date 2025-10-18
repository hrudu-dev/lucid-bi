import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { AthenaQueryTool } from './athena_query';
import { Anomaly, RootCauseAnalysis } from '../types';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

export class RCAEngine {
  private bedrockClient: BedrockRuntimeClient;
  private athenaQuery: AthenaQueryTool;
  private modelId: string;

  constructor() {
    this.bedrockClient = new BedrockRuntimeClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
    this.athenaQuery = new AthenaQueryTool();
    this.modelId = process.env['BEDROCK_MODEL_ID'] || 'anthropic.claude-3-sonnet-20240229-v1:0';
  }

  async performRootCauseAnalysis(anomaly: Anomaly): Promise<RootCauseAnalysis> {
    try {
      // Gather contextual data
      const contextData = await this.gatherContextualData(anomaly);
      
      // Analyze with LLM
      const analysis = await this.analyzeWithLLM(anomaly, contextData);
      
      return {
        anomalyId: anomaly.id,
        causes: analysis.causes,
        recommendations: analysis.recommendations
      };
    } catch (error) {
      console.error('RCA analysis failed:', error);
      return {
        anomalyId: anomaly.id,
        causes: [{
          factor: 'Analysis Error',
          impact: 0,
          confidence: 0,
          description: 'Unable to perform root cause analysis due to system error'
        }],
        recommendations: ['Manual investigation required']
      };
    }
  }

  private async gatherContextualData(anomaly: Anomaly): Promise<any> {
    const queries = this.buildContextualQueries(anomaly);
    const contextData: any = {};

    for (const [key, query] of Object.entries(queries)) {
      try {
        contextData[key] = await this.athenaQuery.executeQuery(query);
      } catch (error) {
        console.warn(`Failed to gather ${key} data:`, error);
        contextData[key] = [];
      }
    }

    return contextData;
  }

  private buildContextualQueries(anomaly: Anomaly): Record<string, string> {
    const timeWindow = this.getTimeWindow(anomaly.timestamp);
    
    return {
      // Sales performance around the anomaly time
      salesTrends: `
        SELECT 
          DATE(order_date) as date,
          COUNT(*) as order_count,
          SUM(total_amount) as revenue,
          AVG(total_amount) as avg_order_value
        FROM orders 
        WHERE order_date >= '${timeWindow.start}' 
          AND order_date <= '${timeWindow.end}'
        GROUP BY DATE(order_date)
        ORDER BY date
      `,
      
      // Marketing campaign performance
      campaignPerformance: `
        SELECT 
          campaign_name,
          channel,
          impressions,
          clicks,
          conversions,
          cost
        FROM campaigns 
        WHERE start_date <= '${timeWindow.end}' 
          AND end_date >= '${timeWindow.start}'
      `,
      
      // Inventory levels
      inventoryLevels: `
        SELECT 
          product_id,
          product_name,
          stock_level,
          reorder_point,
          last_restocked
        FROM inventory 
        WHERE last_updated >= '${timeWindow.start}'
      `,
      
      // Customer behavior
      customerBehavior: `
        SELECT 
          customer_segment,
          COUNT(DISTINCT customer_id) as customer_count,
          AVG(order_frequency) as avg_frequency,
          AVG(lifetime_value) as avg_ltv
        FROM customers 
        WHERE last_order_date >= '${timeWindow.start}'
        GROUP BY customer_segment
      `
    };
  }

  private getTimeWindow(anomalyTime: Date): { start: string; end: string } {
    const start = new Date(anomalyTime);
    start.setDate(start.getDate() - 7); // 7 days before
    
    const end = new Date(anomalyTime);
    end.setDate(end.getDate() + 1); // 1 day after
    
    return {
      start: start.toISOString().split('T')[0]!,
      end: end.toISOString().split('T')[0]!
    };
  }

  private async analyzeWithLLM(anomaly: Anomaly, contextData: any): Promise<{
    causes: Array<{
      factor: string;
      impact: number;
      confidence: number;
      description: string;
    }>;
    recommendations: string[];
  }> {
    const prompt = this.buildAnalysisPrompt(anomaly, contextData);
    const response = await this.invokeModel(prompt);
    return this.parseAnalysisResponse(response);
  }

  private buildAnalysisPrompt(anomaly: Anomaly, contextData: any): string {
    return `
You are a business intelligence analyst performing root cause analysis. Analyze the following anomaly and contextual data to identify potential causes.

ANOMALY DETAILS:
- Description: ${anomaly.description}
- Actual Value: ${anomaly.actualValue}
- Expected Value: ${anomaly.expectedValue}
- Deviation: ${anomaly.deviation}%
- Severity: ${anomaly.severity}
- Timestamp: ${anomaly.timestamp}

CONTEXTUAL DATA:
Sales Trends: ${JSON.stringify(contextData.salesTrends || [], null, 2)}
Campaign Performance: ${JSON.stringify(contextData.campaignPerformance || [], null, 2)}
Inventory Levels: ${JSON.stringify(contextData.inventoryLevels || [], null, 2)}
Customer Behavior: ${JSON.stringify(contextData.customerBehavior || [], null, 2)}

Please analyze this data and provide:
1. Potential root causes with impact assessment (0-100%)
2. Confidence level for each cause (0-100%)
3. Actionable recommendations

Format your response as JSON:
{
  "causes": [
    {
      "factor": "Factor name",
      "impact": 85,
      "confidence": 90,
      "description": "Detailed explanation of how this factor contributed to the anomaly"
    }
  ],
  "recommendations": [
    "Specific actionable recommendation 1",
    "Specific actionable recommendation 2"
  ]
}

Focus on business factors like:
- Marketing campaign changes
- Inventory issues
- Seasonal patterns
- Customer behavior shifts
- External market conditions
- Operational changes
`;
  }

  private async invokeModel(prompt: string): Promise<string> {
    const command = new InvokeModelCommand({
      modelId: this.modelId,
      body: JSON.stringify({
        anthropic_version: "bedrock-2023-05-31",
        max_tokens: 4000,
        messages: [
          {
            role: "user",
            content: prompt
          }
        ]
      }),
      contentType: 'application/json'
    });

    const response = await this.bedrockClient.send(command);
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    return responseBody.content[0].text;
  }

  private parseAnalysisResponse(response: string): {
    causes: Array<{
      factor: string;
      impact: number;
      confidence: number;
      description: string;
    }>;
    recommendations: string[];
  } {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : response;
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error('Failed to parse RCA response:', error);
      return {
        causes: [{
          factor: 'Unknown',
          impact: 50,
          confidence: 30,
          description: 'Unable to determine specific root cause. Manual investigation recommended.'
        }],
        recommendations: ['Conduct manual analysis of the anomaly period']
      };
    }
  }

  async performBatchRCA(anomalies: Anomaly[]): Promise<RootCauseAnalysis[]> {
    const results = [];
    
    for (const anomaly of anomalies) {
      const rca = await this.performRootCauseAnalysis(anomaly);
      results.push(rca);
    }
    
    return results;
  }
}

// Lambda handler
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const rcaEngine = new RCAEngine();
    const body = JSON.parse(event.body || '{}');
    
    let result;
    
    switch (event.pathParameters?.['action']) {
      case 'analyze':
        if (!body.anomaly) {
          throw new Error('Anomaly data is required');
        }
        result = await rcaEngine.performRootCauseAnalysis(body.anomaly);
        break;
        
      case 'batch':
        if (!body.anomalies || !Array.isArray(body.anomalies)) {
          throw new Error('Anomalies array is required');
        }
        result = await rcaEngine.performBatchRCA(body.anomalies);
        break;
        
      default:
        throw new Error('Invalid action');
    }

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ success: true, data: result })
    };
  } catch (error) {
    console.error('RCA Engine handler error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ 
        success: false, 
        error: errorMessage 
      })
    };
  }
};