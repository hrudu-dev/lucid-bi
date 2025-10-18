import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { DataSource, KPI, AnalysisResult } from '../types';

export class PlannerAgent {
  private bedrockClient: BedrockRuntimeClient;
  private modelId: string;

  constructor() {
    this.bedrockClient = new BedrockRuntimeClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
    this.modelId = process.env['BEDROCK_MODEL_ID'] || 'anthropic.claude-3-sonnet-20240229-v1:0';
  }

  async planAnalysis(dataSources: DataSource[], businessContext: string): Promise<{
    kpis: KPI[];
    analysisSteps: string[];
    priority: string;
  }> {
    const prompt = this.buildPlanningPrompt(dataSources, businessContext);
    
    const response = await this.invokeModel(prompt);
    return this.parsePlanningResponse(response);
  }

  private buildPlanningPrompt(dataSources: DataSource[], businessContext: string): string {
    return `
You are a business intelligence planning agent. Given the following data sources and business context, create an analysis plan.

Data Sources:
${dataSources.map(ds => `- ${ds.name} (${ds.type}): ${ds.description || 'No description'}`).join('\n')}

Business Context:
${businessContext}

Please provide:
1. Key Performance Indicators (KPIs) to monitor
2. Analysis steps in order of priority
3. Overall priority level (low/medium/high/critical)

Format your response as JSON with the following structure:
{
  "kpis": [
    {
      "id": "unique_id",
      "name": "KPI Name",
      "description": "Description",
      "query": "SQL query to calculate this KPI",
      "category": "sales|marketing|operations|finance",
      "threshold": {"min": 0, "max": 100}
    }
  ],
  "analysisSteps": ["Step 1", "Step 2", "Step 3"],
  "priority": "high"
}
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

  private parsePlanningResponse(response: string): {
    kpis: KPI[];
    analysisSteps: string[];
    priority: string;
  } {
    try {
      // Extract JSON from response if it's wrapped in text
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : response;
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error('Failed to parse planning response:', error);
      return {
        kpis: [],
        analysisSteps: ['Manual analysis required'],
        priority: 'medium'
      };
    }
  }

  async executeAnalysisPlan(kpis: KPI[]): Promise<AnalysisResult> {
    // This would coordinate with other tools to execute the analysis
    // For now, return a placeholder structure
    return {
      kpis,
      anomalies: [],
      rootCauses: [],
      recommendations: [],
      narrative: 'Analysis in progress...',
      timestamp: new Date()
    };
  }
}