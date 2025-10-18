import { AthenaClient, StartQueryExecutionCommand, GetQueryExecutionCommand, GetQueryResultsCommand } from '@aws-sdk/client-athena';
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

export class AthenaQueryTool {
    private athenaClient: AthenaClient;
    private database: string;
    private outputLocation: string;

    constructor() {
        this.athenaClient = new AthenaClient({ region: process.env['AWS_REGION'] || 'us-east-1' });
        this.database = process.env['GLUE_DATABASE'] || `lucidbi_${process.env['ENVIRONMENT'] || 'dev'}`;
        this.outputLocation = process.env['ATHENA_OUTPUT_LOCATION'] || `s3://lucidbi-data-${process.env['ENVIRONMENT'] || 'dev'}-${process.env['AWS_ACCOUNT_ID']}/athena-results/`;
    }

    async executeQuery(query: string): Promise<any[]> {
        try {
            // Start query execution
            const startCommand = new StartQueryExecutionCommand({
                QueryString: query,
                QueryExecutionContext: {
                    Database: this.database
                },
                ResultConfiguration: {
                    OutputLocation: this.outputLocation
                }
            });

            const startResult = await this.athenaClient.send(startCommand);
            const queryExecutionId = startResult.QueryExecutionId!;

            // Wait for query completion
            await this.waitForQueryCompletion(queryExecutionId);

            // Get results
            const resultsCommand = new GetQueryResultsCommand({
                QueryExecutionId: queryExecutionId
            });

            const resultsResponse = await this.athenaClient.send(resultsCommand);
            return this.parseQueryResults(resultsResponse);
        } catch (error) {
            console.error('Athena query execution failed:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Query execution failed: ${errorMessage}`);
        }
    }

    private async waitForQueryCompletion(queryExecutionId: string): Promise<void> {
        const maxAttempts = 30;
        let attempts = 0;

        while (attempts < maxAttempts) {
            const command = new GetQueryExecutionCommand({
                QueryExecutionId: queryExecutionId
            });

            const response = await this.athenaClient.send(command);
            const status = response.QueryExecution?.Status?.State;

            if (status === 'SUCCEEDED') {
                return;
            } else if (status === 'FAILED' || status === 'CANCELLED') {
                throw new Error(`Query ${status}: ${response.QueryExecution?.Status?.StateChangeReason}`);
            }

            // Wait 2 seconds before next check
            await new Promise(resolve => setTimeout(resolve, 2000));
            attempts++;
        }

        throw new Error('Query execution timeout');
    }

    private parseQueryResults(response: any): any[] {
        if (!response.ResultSet?.Rows) {
            return [];
        }

        const rows = response.ResultSet.Rows;
        if (rows.length === 0) {
            return [];
        }

        // First row contains column names
        const headers = rows[0].Data.map((col: any) => col.VarCharValue);

        // Parse data rows
        const results = [];
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const rowData: any = {};

            for (let j = 0; j < headers.length; j++) {
                const value = row.Data[j]?.VarCharValue;
                rowData[headers[j]] = this.parseValue(value);
            }

            results.push(rowData);
        }

        return results;
    }

    private parseValue(value: string): any {
        if (value === null || value === undefined || value === '') {
            return null;
        }

        // Try to parse as number
        const numValue = Number(value);
        if (!isNaN(numValue)) {
            return numValue;
        }

        // Try to parse as boolean
        if (value.toLowerCase() === 'true') return true;
        if (value.toLowerCase() === 'false') return false;

        // Try to parse as date
        const dateValue = new Date(value);
        if (!isNaN(dateValue.getTime())) {
            return dateValue;
        }

        // Return as string
        return value;
    }

    async getTableSchema(tableName: string): Promise<any> {
        const query = `DESCRIBE ${tableName}`;
        return await this.executeQuery(query);
    }

    async listTables(): Promise<string[]> {
        const query = 'SHOW TABLES';
        const results = await this.executeQuery(query);
        return results.map(row => row.tab_name || row.table_name);
    }
}

// Lambda handler
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        const athenaQuery = new AthenaQueryTool();
        const body = JSON.parse(event.body || '{}');

        let result;

        switch (event.httpMethod) {
            case 'POST':
                if (body.query) {
                    result = await athenaQuery.executeQuery(body.query);
                } else {
                    throw new Error('Query is required');
                }
                break;

            case 'GET':
                if (event.pathParameters?.['action'] === 'tables') {
                    result = await athenaQuery.listTables();
                } else if (event.pathParameters?.['action'] === 'schema' && event.queryStringParameters?.['table']) {
                    result = await athenaQuery.getTableSchema(event.queryStringParameters['table']);
                } else {
                    throw new Error('Invalid action');
                }
                break;

            default:
                throw new Error('Method not allowed');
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
        console.error('Athena query handler error:', error);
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