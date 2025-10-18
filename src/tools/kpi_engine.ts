import { AthenaQueryTool } from './athena_query';
import { KPI, Anomaly } from '../types';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

export class KPIEngine {
  private athenaQuery: AthenaQueryTool;

  constructor() {
    this.athenaQuery = new AthenaQueryTool();
  }

  async calculateKPIs(kpis: KPI[]): Promise<Array<KPI & { currentValue: number; previousValue?: number }>> {
    const results = [];

    for (const kpi of kpis) {
      try {
        const currentValue = await this.calculateKPI(kpi);
        const previousValue = await this.calculatePreviousKPI(kpi);
        
        results.push({
          ...kpi,
          currentValue,
          previousValue
        });
      } catch (error) {
        console.error(`Failed to calculate KPI ${kpi.id}:`, error);
        results.push({
          ...kpi,
          currentValue: 0,
          previousValue: 0
        });
      }
    }

    return results;
  }

  private async calculateKPI(kpi: KPI): Promise<number> {
    const results = await this.athenaQuery.executeQuery(kpi.query);
    
    if (results.length === 0) {
      return 0;
    }

    // Assume the first column of the first row contains the KPI value
    const firstRow = results[0];
    const firstValue = Object.values(firstRow)[0];
    
    return typeof firstValue === 'number' ? firstValue : parseFloat(String(firstValue)) || 0;
  }

  private async calculatePreviousKPI(kpi: KPI): Promise<number> {
    // Modify query to get previous period data
    // This is a simplified approach - in practice, you'd need more sophisticated date handling
    const previousQuery = kpi.query.replace(
      /WHERE/i, 
      'WHERE date_column >= date_add(\'day\', -30, current_date) AND date_column < current_date AND'
    );

    try {
      const results = await this.athenaQuery.executeQuery(previousQuery);
      if (results.length === 0) {
        return 0;
      }

      const firstRow = results[0];
      const firstValue = Object.values(firstRow)[0];
      return typeof firstValue === 'number' ? firstValue : parseFloat(String(firstValue)) || 0;
    } catch (error) {
      console.warn('Could not calculate previous KPI value:', error);
      return 0;
    }
  }

  async detectAnomalies(kpiResults: Array<KPI & { currentValue: number; previousValue?: number }>): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    for (const kpiResult of kpiResults) {
      const anomaly = this.analyzeKPIForAnomalies(kpiResult);
      if (anomaly) {
        anomalies.push(anomaly);
      }
    }

    return anomalies;
  }

  private analyzeKPIForAnomalies(kpiResult: KPI & { currentValue: number; previousValue?: number }): Anomaly | null {
    const { currentValue, previousValue, threshold } = kpiResult;

    // Check threshold violations
    if (threshold) {
      if (threshold.min !== undefined && currentValue < threshold.min) {
        return this.createAnomaly(kpiResult, 'below_threshold', threshold.min);
      }
      if (threshold.max !== undefined && currentValue > threshold.max) {
        return this.createAnomaly(kpiResult, 'above_threshold', threshold.max);
      }
    }

    // Check for significant changes from previous period
    if (previousValue !== undefined && previousValue > 0) {
      const changePercent = ((currentValue - previousValue) / previousValue) * 100;
      
      if (Math.abs(changePercent) > 20) { // 20% change threshold
        return this.createAnomaly(kpiResult, 'significant_change', previousValue, changePercent);
      }
    }

    return null;
  }

  private createAnomaly(
    kpiResult: KPI & { currentValue: number; previousValue?: number }, 
    type: string, 
    expectedValue: number, 
    deviation?: number
  ): Anomaly {
    const severity = this.calculateSeverity(Math.abs(deviation || 0));
    
    return {
      id: `anomaly_${kpiResult.id}_${Date.now()}`,
      kpiId: kpiResult.id,
      timestamp: new Date(),
      actualValue: kpiResult.currentValue,
      expectedValue,
      deviation: deviation || ((kpiResult.currentValue - expectedValue) / expectedValue) * 100,
      severity,
      description: this.generateAnomalyDescription(kpiResult, type, deviation)
    };
  }

  private calculateSeverity(deviationPercent: number): 'low' | 'medium' | 'high' | 'critical' {
    if (deviationPercent > 50) return 'critical';
    if (deviationPercent > 30) return 'high';
    if (deviationPercent > 15) return 'medium';
    return 'low';
  }

  private generateAnomalyDescription(
    kpiResult: KPI & { currentValue: number; previousValue?: number }, 
    type: string, 
    deviation?: number
  ): string {
    switch (type) {
      case 'below_threshold':
        return `${kpiResult.name} is below the minimum threshold (${kpiResult.currentValue} < ${kpiResult.threshold?.min})`;
      case 'above_threshold':
        return `${kpiResult.name} is above the maximum threshold (${kpiResult.currentValue} > ${kpiResult.threshold?.max})`;
      case 'significant_change':
        const direction = deviation! > 0 ? 'increased' : 'decreased';
        return `${kpiResult.name} has ${direction} by ${Math.abs(deviation!).toFixed(1)}% from the previous period`;
      default:
        return `Anomaly detected in ${kpiResult.name}`;
    }
  }

  async getKPITrends(_kpiId: string, days: number = 30): Promise<Array<{ date: string; value: number }>> {
    // This would implement trend analysis over time
    // For now, return mock data
    const trends: Array<{ date: string; value: number }> = [];
    const today = new Date();
    
    for (let i = days; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      trends.push({
        date: date.toISOString().split('T')[0]!,
        value: Math.random() * 100 // Mock data
      });
    }
    
    return trends;
  }
}

// Lambda handler
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    const kpiEngine = new KPIEngine();
    const body = JSON.parse(event.body || '{}');
    
    let result;
    
    switch (event.pathParameters?.['action']) {
      case 'calculate':
        if (!body.kpis || !Array.isArray(body.kpis)) {
          throw new Error('KPIs array is required');
        }
        result = await kpiEngine.calculateKPIs(body.kpis);
        break;
        
      case 'anomalies':
        if (!body.kpiResults || !Array.isArray(body.kpiResults)) {
          throw new Error('KPI results array is required');
        }
        result = await kpiEngine.detectAnomalies(body.kpiResults);
        break;
        
      case 'trends':
        const kpiId = event.queryStringParameters?.['kpiId'];
        const days = parseInt(event.queryStringParameters?.['days'] || '30');
        if (!kpiId) {
          throw new Error('KPI ID is required');
        }
        result = await kpiEngine.getKPITrends(kpiId, days);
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
    console.error('KPI Engine handler error:', error);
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