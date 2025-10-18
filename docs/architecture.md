# LucidBI Architecture

## Overview

LucidBI is built as a serverless, multi-agent AI system on AWS that transforms raw business data into actionable insights through automated analysis and narrative generation.

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Data Sources  │    │   AI Agents     │    │   Outputs       │
│                 │    │                 │    │                 │
│ • S3 Data Lake  │───▶│ • Planner Agent │───▶│ • Insights      │
│ • Athena        │    │ • Narrator Agent│    │ • Narratives    │
│ • Glue Catalog  │    │                 │    │ • Actions       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Analysis      │    │   AI Tools      │    │  Notifications  │
│   Tools         │    │                 │    │                 │
│ • KPI Engine    │    │ • AWS Bedrock   │    │ • SNS Alerts    │
│ • RCA Engine    │    │ • Claude LLM    │    │ • Email Reports │
│ • Action Writer │    │ • SQL Analytics │    │ • Dashboard     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Core Components

### 1. Multi-Agent System

#### Planner Agent
- **Purpose**: Orchestrates analysis workflow
- **Responsibilities**:
  - Analyzes available data sources
  - Identifies relevant KPIs based on business context
  - Creates analysis execution plan
  - Prioritizes analysis tasks

#### Narrator Agent
- **Purpose**: Transforms analysis results into human-readable insights
- **Responsibilities**:
  - Generates business narratives from data
  - Creates executive summaries
  - Produces actionable recommendations
  - Formats insights for different audiences

### 2. Analysis Tools

#### KPI Engine
- **Purpose**: Automated key performance indicator calculation
- **Features**:
  - Dynamic KPI calculation from SQL queries
  - Threshold-based anomaly detection
  - Trend analysis and comparison
  - Performance benchmarking

#### Root Cause Analysis (RCA) Engine
- **Purpose**: Identifies underlying causes of anomalies
- **Features**:
  - Multi-dimensional data correlation
  - AI-powered causal inference
  - Contextual data gathering
  - Impact assessment and confidence scoring

#### Action Writer
- **Purpose**: Generates actionable business recommendations
- **Features**:
  - AI-generated action plans
  - Priority-based recommendation ranking
  - Resource requirement estimation
  - Success metric definition

### 3. Data Layer

#### AWS Athena Integration
- **Purpose**: Serverless SQL analytics engine
- **Features**:
  - Query execution against S3 data
  - Schema discovery via Glue Catalog
  - Cost-effective data processing
  - Scalable query performance

#### S3 Data Lake
- **Purpose**: Centralized data storage
- **Features**:
  - Raw data ingestion
  - Structured and unstructured data support
  - Versioning and lifecycle management
  - Security and access control

### 4. AI/ML Layer

#### AWS Bedrock Integration
- **Purpose**: Large Language Model inference
- **Features**:
  - Claude 3 Sonnet for reasoning tasks
  - Prompt engineering for business context
  - Structured output generation
  - Cost-optimized model selection

## Data Flow

1. **Data Ingestion**: Raw business data flows into S3 data lake
2. **Schema Discovery**: AWS Glue catalogs data structure and metadata
3. **Analysis Planning**: Planner Agent identifies KPIs and creates analysis plan
4. **KPI Calculation**: KPI Engine executes SQL queries via Athena
5. **Anomaly Detection**: Statistical analysis identifies performance deviations
6. **Root Cause Analysis**: RCA Engine investigates anomaly causes using AI
7. **Action Generation**: Action Writer creates specific recommendations
8. **Narrative Creation**: Narrator Agent transforms results into business insights
9. **Notification**: Critical alerts sent via SNS to stakeholders

## Deployment Architecture

### Serverless Components
- **API Gateway**: RESTful API endpoints
- **Lambda Functions**: Serverless compute for each tool
- **S3**: Data storage and static web hosting
- **Athena**: Query execution engine
- **Bedrock**: AI model inference
- **SNS**: Notification delivery
- **CloudFormation/SAM**: Infrastructure as Code

### Security
- **IAM Roles**: Least privilege access control
- **VPC**: Network isolation (optional)
- **Encryption**: Data at rest and in transit
- **API Authentication**: Token-based access control

## Scalability Considerations

### Performance
- **Concurrent Processing**: Parallel analysis execution
- **Query Optimization**: Efficient SQL generation
- **Caching**: Result caching for repeated queries
- **Batch Processing**: Bulk anomaly analysis

### Cost Optimization
- **On-Demand Scaling**: Pay-per-use serverless model
- **Query Optimization**: Minimize Athena scan costs
- **Model Selection**: Appropriate LLM for task complexity
- **Data Partitioning**: Efficient S3 data organization

## Integration Points

### External Systems
- **Business Intelligence Tools**: Tableau, PowerBI integration
- **Data Warehouses**: Redshift, Snowflake connectivity
- **CRM Systems**: Salesforce, HubSpot data ingestion
- **ERP Systems**: SAP, Oracle data integration

### API Endpoints
- **Analysis Execution**: `/api/analysis/execute`
- **KPI Calculation**: `/api/kpis/calculate`
- **Anomaly Detection**: `/api/kpis/anomalies`
- **Root Cause Analysis**: `/api/rca/analyze`
- **Action Generation**: `/api/actions/generate`
- **Narrative Creation**: `/api/narrative/generate`

## Monitoring and Observability

### Metrics
- **Analysis Execution Time**: Performance monitoring
- **Anomaly Detection Accuracy**: Quality metrics
- **User Engagement**: Dashboard usage analytics
- **Cost Tracking**: AWS resource utilization

### Logging
- **Structured Logging**: JSON-formatted application logs
- **Error Tracking**: Exception monitoring and alerting
- **Audit Trail**: Analysis execution history
- **Performance Profiling**: Bottleneck identification