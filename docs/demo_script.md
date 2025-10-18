# LucidBI Demo Script

## Demo Overview

This demo showcases LucidBI's ability to autonomously analyze business data, detect anomalies, perform root cause analysis, and generate actionable insights using AI agents.

## Prerequisites

1. AWS Account with appropriate permissions
2. Sample data uploaded to S3
3. Glue catalog configured
4. LucidBI deployed and running

## Demo Scenario: E-commerce Business Analysis

### Background Story
"You're the CEO of a growing e-commerce company. It's Monday morning, and you want to understand how your business performed over the weekend and what actions you should take this week."

## Demo Steps

### Step 1: Data Source Discovery (2 minutes)

**Action**: Show available data sources
```bash
curl -X GET "https://your-api-gateway-url/api/datasources"
```

**Expected Output**: List of tables (orders, inventory, campaigns)

**Narrative**: 
"LucidBI automatically discovers your data sources. We can see we have order data, inventory levels, and marketing campaign performance data available for analysis."

### Step 2: Automated Analysis Execution (3 minutes)

**Action**: Trigger full analysis
```bash
curl -X POST "https://your-api-gateway-url/api/analysis/execute" \
  -H "Content-Type: application/json" \
  -d '{
    "dataSources": [
      {"id": "orders", "name": "orders", "type": "athena"},
      {"id": "inventory", "name": "inventory", "type": "athena"},
      {"id": "campaigns", "name": "campaigns", "type": "athena"}
    ],
    "businessContext": "E-commerce company focusing on electronics, clothing, and books. Key concerns are revenue growth, inventory management, and marketing ROI."
  }'
```

**Expected Output**: Comprehensive analysis with KPIs, anomalies, and recommendations

**Narrative**: 
"Watch as LucidBI's AI agents work together:
1. The Planner Agent identifies relevant KPIs based on our business context
2. The system calculates current performance metrics
3. Anomaly detection algorithms identify unusual patterns
4. Root cause analysis investigates why anomalies occurred
5. The Narrator Agent creates human-readable insights"

### Step 3: Key Findings Walkthrough (5 minutes)

#### Revenue Analysis
**Show**: Total revenue, average order value, conversion rates

**Sample Insight**: 
"Revenue is down 15% from last month, primarily due to a 25% drop in electronics sales. However, clothing sales increased by 10%, partially offsetting the decline."

#### Anomaly Detection
**Show**: Detected anomalies with severity levels

**Sample Anomaly**: 
"Critical anomaly detected: Electronics conversion rate dropped from 85% to 60% over the weekend."

#### Root Cause Analysis
**Show**: AI-generated root cause analysis

**Sample RCA**: 
"Analysis indicates three primary factors:
1. Electronics Flash Sale campaign ended Friday (Impact: 40%, Confidence: 90%)
2. Competitor launched major promotion (Impact: 35%, Confidence: 75%)
3. Key electronics products went out of stock (Impact: 25%, Confidence: 85%)"

### Step 4: Action Recommendations (3 minutes)

**Show**: Prioritized action recommendations

**Sample Recommendations**:

**Immediate Actions (Next 7 days)**:
- Restock high-demand electronics products (iPhone cases, wireless headphones)
- Launch counter-promotion to compete with competitor pricing
- Increase social media advertising budget by 30%

**Short-term Actions (Next 30 days)**:
- Analyze competitor pricing strategy and adjust accordingly
- Implement dynamic pricing for electronics category
- Develop customer retention campaign for electronics buyers

**Long-term Actions (Next 90 days)**:
- Diversify electronics supplier base to prevent stockouts
- Implement predictive inventory management
- Develop exclusive product partnerships

### Step 5: Executive Summary (2 minutes)

**Show**: AI-generated executive summary

**Sample Summary**:
"Weekend Performance Summary: Revenue declined 15% due to electronics category challenges, but strong clothing performance indicates healthy underlying demand. Immediate inventory restocking and competitive pricing adjustments could recover 60-70% of lost revenue within two weeks. Recommended actions focus on supply chain resilience and competitive positioning."

### Step 6: Real-time Monitoring (2 minutes)

**Action**: Show KPI trends and monitoring

**Narrative**: 
"LucidBI continuously monitors your KPIs. As new data arrives, the system automatically detects changes and can alert you to emerging issues before they become critical problems."

## Demo Variations

### Scenario A: Marketing Campaign Analysis
Focus on campaign ROI, customer acquisition costs, and channel performance optimization.

### Scenario B: Inventory Management Crisis
Demonstrate how LucidBI detects stockout risks and recommends reorder strategies.

### Scenario C: Customer Behavior Analysis
Show customer segmentation insights and retention recommendations.

## Interactive Elements

### Live Q&A Responses
- "What if I want to drill down into a specific product category?"
- "How does the system handle seasonal patterns?"
- "Can I customize the KPIs for my industry?"
- "How accurate are the root cause analyses?"

### Custom Analysis
Allow audience to suggest business scenarios for live analysis.

## Technical Deep Dive (Optional)

### Architecture Overview
- Multi-agent AI system
- AWS Bedrock integration
- Serverless scalability
- Real-time processing

### AI Capabilities
- Natural language generation
- Causal inference
- Pattern recognition
- Predictive analytics

## Demo Conclusion

### Key Value Propositions
1. **Autonomous Intelligence**: No manual dashboard creation required
2. **Actionable Insights**: Specific recommendations, not just charts
3. **Root Cause Analysis**: Understanding why, not just what
4. **Natural Language**: Business-friendly explanations
5. **Real-time Monitoring**: Continuous business health assessment

### Next Steps
- Trial deployment options
- Custom integration possibilities
- Training and onboarding process
- Support and maintenance plans

## Demo Tips

### Preparation
- Test all API endpoints beforehand
- Prepare backup screenshots for network issues
- Have sample data ready to show
- Practice timing for each section

### Presentation Style
- Start with business problem, not technology
- Use real business scenarios
- Show, don't just tell
- Encourage questions throughout
- Focus on business value over technical features

### Common Questions & Answers

**Q**: "How does this compare to traditional BI tools?"
**A**: "Traditional BI requires manual dashboard creation and human interpretation. LucidBI autonomously analyzes data and provides narrative insights with specific action recommendations."

**Q**: "What about data privacy and security?"
**A**: "All data processing happens within your AWS environment. LucidBI uses AWS security best practices and doesn't store sensitive data outside your infrastructure."

**Q**: "How long does it take to set up?"
**A**: "Initial deployment takes 30-60 minutes. Data source integration depends on your existing infrastructure, typically 1-2 days for full setup."

**Q**: "Can it handle our data volume?"
**A**: "LucidBI is built on serverless AWS services that automatically scale. We've tested with datasets ranging from thousands to millions of records."