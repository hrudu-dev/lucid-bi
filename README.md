# LucidBI

An open-source, multi-step AI agent built on AWS Bedrock AgentCore that transforms raw business data into clear, actionable insights.

## Overview

LucidBI autonomously connects to data lakes (via S3, Glue, and Athena), analyzes key performance metrics, detects anomalies, performs root-cause analysis, and recommends next best actions — all powered by reasoning LLMs.

## Features

- **Autonomous Data Connection**: Seamlessly connects to AWS data lakes (S3, Glue, Athena)
- **KPI Analysis**: Automated key performance metric analysis
- **Anomaly Detection**: Intelligent detection of data anomalies
- **Root Cause Analysis**: Deep dive analysis to identify underlying issues
- **Action Recommendations**: AI-powered next best action suggestions
- **Narrative Generation**: Human-readable insights from complex datasets

## Architecture

- **Multi-Agent System**: Planner and Narrator agents working in coordination
- **SQL Analytics**: Athena-based query engine for data analysis
- **LLM Reasoning**: AWS Bedrock integration for intelligent analysis
- **Serverless**: Built on AWS Lambda for scalability

## Quick Start

1. Deploy infrastructure using AWS SAM
2. Upload sample data to S3
3. Configure Athena data sources
4. Access insights via web UI

## License

MIT License