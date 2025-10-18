import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { AnalysisResult, ActionRecommendation } from '../types';

export class NarratorAgent {
  private bedrockClient: BedrockRuntimeClient;
  private modelId: string;

  constructor() {
    this.bedrockClient = new BedrockRuntimeClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
    this.modelId = process.env['BEDROCK_MODEL_ID'] || 'anthropic.claude-3-sonnet-20240229-v1:0';
  }

  async generateNarrative(analysisResult: AnalysisResult): Promise<string> {
    const prompt = this.buildNarrativePrompt(analysisResult);
    return await this.invokeModel(prompt);
  }

  async generateExecutiveSummary(analysisResult: AnalysisResult): Promise<string> {
    const prompt = this.buildExecutiveSummaryPrompt(analysisResult);
    return await this.invokeModel(prompt);
  }

  async generateActionPlan(recommendations: ActionRecommendation[]): Promise<string> {
    const prompt = this.buildActionPlanPrompt(recommendations);
    return await this.invokeModel(prompt);
  }

  private buildNarrativePrompt(analysisResult: AnalysisResult): string {
    return `
You are a business intelligence narrator. Create a clear, human-readable narrative from the following analysis results.

KPIs Analyzed:
${analysisResult.kpis.map(kpi => `- ${kpi.name}: ${kpi.description}`).join('\n')}

Anomalies Detected:
${analysisResult.anomalies.map(anomaly => 
  `- ${anomaly.description} (Severity: ${anomaly.severity}, Deviation: ${anomaly.deviation}%)`
).join('\n')}

Root Cause Analysis:
${analysisResult.rootCauses.map(rca => 
  rca.causes.map(cause => `- ${cause.factor}: ${cause.description} (Impact: ${cause.impact}%)`).join('\n')
).join('\n')}

Recommendations:
${analysisResult.recommendations.map(rec => 
  `- ${rec.title} (Priority: ${rec.priority}): ${rec.description}`
).join('\n')}

Please create a comprehensive narrative that:
1. Summarizes the current business performance
2. Highlights key findings and anomalies
3. Explains the root causes in business terms
4. Presents actionable recommendations
5. Uses clear, non-technical language suitable for business stakeholders

Keep the narrative engaging and focused on business impact.
`;
  }

  private buildExecutiveSummaryPrompt(analysisResult: AnalysisResult): string {
    return `
Create a concise executive summary (2-3 paragraphs) from this business intelligence analysis:

Key Metrics: ${analysisResult.kpis.length} KPIs analyzed
Anomalies: ${analysisResult.anomalies.length} issues detected
Critical Issues: ${analysisResult.anomalies.filter(a => a.severity === 'critical').length}
Recommendations: ${analysisResult.recommendations.length} action items

Focus on:
- Overall business health
- Most critical issues requiring immediate attention
- Top 3 recommended actions
- Expected business impact

Use executive-level language and focus on strategic implications.
`;
  }

  private buildActionPlanPrompt(recommendations: ActionRecommendation[]): string {
    return `
Create a structured action plan from these recommendations:

${recommendations.map((rec, index) => 
  `${index + 1}. ${rec.title} (Priority: ${rec.priority})
     Description: ${rec.description}
     Impact: ${rec.estimatedImpact}
     Timeframe: ${rec.timeframe}`
).join('\n\n')}

Format as a clear action plan with:
- Immediate actions (next 7 days)
- Short-term actions (next 30 days)
- Long-term actions (next 90 days)
- Success metrics for each action
- Resource requirements

Use bullet points and clear timelines.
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

  async generateInsightReport(analysisResult: AnalysisResult): Promise<{
    narrative: string;
    executiveSummary: string;
    actionPlan: string;
  }> {
    const [narrative, executiveSummary, actionPlan] = await Promise.all([
      this.generateNarrative(analysisResult),
      this.generateExecutiveSummary(analysisResult),
      this.generateActionPlan(analysisResult.recommendations)
    ]);

    return {
      narrative,
      executiveSummary,
      actionPlan
    };
  }
}