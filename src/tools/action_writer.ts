import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { ActionRecommendation, RootCauseAnalysis, Anomaly } from '../types';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

export class ActionWriter {
  private snsClient: SNSClient;
  private bedrockClient: BedrockRuntimeClient;
  private modelId: string;
  private notificationTopicArn: string;

  constructor() {
    this.snsClient = new SNSClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
    this.bedrockClient = new BedrockRuntimeClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
    this.modelId = process.env['BEDROCK_MODEL_ID'] || 'anthropic.claude-3-sonnet-20240229-v1:0';
    this.notificationTopicArn = process.env['SNS_TOPIC_ARN'] || '';
  }

  async generateActionRecommendations(
    anomalies: Anomaly[], 
    rootCauses: RootCauseAnalysis[]
  ): Promise<ActionRecommendation[]> {
    const prompt = this.buildActionPrompt(anomalies, rootCauses);
    const response = await this.invokeModel(prompt);
    return this.parseActionResponse(response);
  }

  private buildActionPrompt(anomalies: Anomaly[], rootCauses: RootCauseAnalysis[]): string {
    return `
You are a business strategy consultant. Based on the following anomalies and root cause analysis, generate specific, actionable recommendations.

ANOMALIES DETECTED:
${anomalies.map(anomaly => `
- ${anomaly.description}
  Severity: ${anomaly.severity}
  Deviation: ${anomaly.deviation}%
  Impact: ${anomaly.actualValue} vs expected ${anomaly.expectedValue}
`).join('\n')}

ROOT CAUSE ANALYSIS:
${rootCauses.map(rca => `
Anomaly: ${rca.anomalyId}
Key Causes:
${rca.causes.map(cause => `  - ${cause.factor} (Impact: ${cause.impact}%, Confidence: ${cause.confidence}%): ${cause.description}`).join('\n')}
`).join('\n')}

Generate actionable recommendations that:
1. Address the root causes directly
2. Are specific and measurable
3. Include realistic timeframes
4. Consider business impact and resource requirements
5. Are prioritized by urgency and impact

Format as JSON:
{
  "recommendations": [
    {
      "id": "unique_id",
      "title": "Clear, actionable title",
      "description": "Detailed description of the action to take",
      "priority": "low|medium|high|urgent",
      "category": "marketing|sales|operations|finance|product",
      "estimatedImpact": "Quantified expected impact",
      "timeframe": "Realistic timeframe (e.g., '1-2 weeks', '1 month')",
      "resources": "Required resources or team involvement",
      "successMetrics": "How to measure success"
    }
  ]
}

Focus on practical business actions like:
- Marketing campaign adjustments
- Inventory management changes
- Pricing strategy modifications
- Customer engagement initiatives
- Operational improvements
- Resource reallocation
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

  private parseActionResponse(response: string): ActionRecommendation[] {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : response;
      const parsed = JSON.parse(jsonStr);
      
      return parsed.recommendations.map((rec: any) => ({
        id: rec.id || `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: rec.title,
        description: rec.description,
        priority: rec.priority || 'medium',
        category: rec.category || 'operations',
        estimatedImpact: rec.estimatedImpact || 'To be determined',
        timeframe: rec.timeframe || '2-4 weeks'
      }));
    } catch (error) {
      console.error('Failed to parse action response:', error);
      return [{
        id: `fallback_${Date.now()}`,
        title: 'Manual Review Required',
        description: 'Unable to generate automated recommendations. Please review anomalies manually.',
        priority: 'medium',
        category: 'operations',
        estimatedImpact: 'Unknown',
        timeframe: 'Immediate'
      }];
    }
  }

  async sendNotification(
    recommendations: ActionRecommendation[], 
    anomalies: Anomaly[]
  ): Promise<void> {
    if (!this.notificationTopicArn) {
      console.warn('No SNS topic configured for notifications');
      return;
    }

    const message = this.buildNotificationMessage(recommendations, anomalies);
    
    try {
      const command = new PublishCommand({
        TopicArn: this.notificationTopicArn,
        Message: message,
        Subject: 'LucidBI: New Business Intelligence Alert'
      });

      await this.snsClient.send(command);
      console.log('Notification sent successfully');
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }

  private buildNotificationMessage(
    recommendations: ActionRecommendation[], 
    anomalies: Anomaly[]
  ): string {
    const criticalAnomalies = anomalies.filter(a => a.severity === 'critical').length;
    const highPriorityActions = recommendations.filter(r => r.priority === 'urgent' || r.priority === 'high').length;

    return `
LucidBI Business Intelligence Alert

SUMMARY:
- ${anomalies.length} anomalies detected
- ${criticalAnomalies} critical issues requiring immediate attention
- ${recommendations.length} action recommendations generated
- ${highPriorityActions} high-priority actions identified

CRITICAL ANOMALIES:
${anomalies.filter(a => a.severity === 'critical').map(a => `• ${a.description}`).join('\n')}

TOP RECOMMENDATIONS:
${recommendations.slice(0, 3).map(r => `• ${r.title} (${r.priority} priority)`).join('\n')}

Please review the full analysis in the LucidBI dashboard for detailed insights and complete action plan.

Generated at: ${new Date().toISOString()}
`;
  }

  async createActionPlan(recommendations: ActionRecommendation[]): Promise<{
    immediate: ActionRecommendation[];
    shortTerm: ActionRecommendation[];
    longTerm: ActionRecommendation[];
  }> {
    const immediate = recommendations.filter(r => 
      r.priority === 'urgent' || r.timeframe.toLowerCase().includes('immediate')
    );
    
    const shortTerm = recommendations.filter(r => 
      (r.priority === 'high' || r.priority === 'medium') && 
      !immediate.includes(r) &&
      (r.timeframe.toLowerCase().includes('week') || r.timeframe.toLowerCase().includes('month'))
    );
    
    const longTerm = recommendations.filter(r => 
      !immediate.includes(r) && !shortTerm.includes(r)
    );

    return { immediate, shortTerm, longTerm };
  }

  async trackActionProgress(actionId: string, status: 'pending' | 'in_progress' | 'completed' | 'cancelled'): Promise<void> {
    // In a real implementation, this would update a database or tracking system
    console.log(`Action ${actionId} status updated to: ${status}`);
    
    // Could send status updates via SNS or store in DynamoDB
    if (status === 'completed' && this.notificationTopicArn) {
      try {
        const command = new PublishCommand({
          TopicArn: this.notificationTopicArn,
          Message: `Action ${actionId} has been completed successfully.`,
          Subject: 'LucidBI: Action Completed'
        });
        
        await this.snsClient.send(command);
      } catch (error) {
        console.error('Failed to send completion notification:', error);
      }
    }
  }
}

// Lambda handler
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const actionWriter = new ActionWriter();
    const body = JSON.parse(event.body || '{}');
    
    let result;
    
    switch (event.pathParameters?.['action']) {
      case 'generate':
        if (!body.anomalies || !body.rootCauses) {
          throw new Error('Anomalies and root causes are required');
        }
        result = await actionWriter.generateActionRecommendations(body.anomalies, body.rootCauses);
        break;
        
      case 'notify':
        if (!body.recommendations || !body.anomalies) {
          throw new Error('Recommendations and anomalies are required');
        }
        await actionWriter.sendNotification(body.recommendations, body.anomalies);
        result = { success: true, message: 'Notification sent' };
        break;
        
      case 'plan':
        if (!body.recommendations) {
          throw new Error('Recommendations are required');
        }
        result = await actionWriter.createActionPlan(body.recommendations);
        break;
        
      case 'track':
        const actionId = event.queryStringParameters?.['actionId'];
        const status = event.queryStringParameters?.['status'] as any;
        if (!actionId || !status) {
          throw new Error('Action ID and status are required');
        }
        await actionWriter.trackActionProgress(actionId, status);
        result = { success: true, message: 'Status updated' };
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
    console.error('Action Writer handler error:', error);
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