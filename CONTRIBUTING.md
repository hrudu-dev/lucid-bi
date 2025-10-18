# Contributing to LucidBI

Thank you for your interest in contributing to LucidBI! This document provides guidelines and information for contributors.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Contributing Guidelines](#contributing-guidelines)
- [Pull Request Process](#pull-request-process)
- [Issue Guidelines](#issue-guidelines)
- [Coding Standards](#coding-standards)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

This project adheres to our [Code of Conduct](CODE_OF_CONDUCT.md). By participating, you are expected to uphold this code.

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- AWS CLI configured with appropriate permissions
- Git
- TypeScript knowledge
- Basic understanding of AWS services (Lambda, S3, Athena, Bedrock)

### Development Setup

1. **Fork and Clone**
   ```bash
   git clone https://github.com/your-username/lucidbi.git
   cd lucidbi
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.local .env
   # Edit .env with your AWS configuration
   ```

4. **Build the Project**
   ```bash
   npm run build
   ```

5. **Run Tests**
   ```bash
   npm test
   ```

6. **Start Development Server**
   ```bash
   npm run dev
   ```

## Contributing Guidelines

### Types of Contributions

We welcome the following types of contributions:

#### 🐛 Bug Fixes
- Fix existing functionality that isn't working as expected
- Improve error handling and edge cases
- Performance optimizations

#### ✨ New Features
- New AI agents or analysis tools
- Additional data source integrations
- Enhanced visualization capabilities
- New KPI calculations

#### 📚 Documentation
- API documentation improvements
- Tutorial and guide creation
- Code comments and examples
- Architecture documentation

#### 🧪 Testing
- Unit test coverage improvements
- Integration test development
- Performance testing
- Security testing

#### 🔧 Infrastructure
- CI/CD pipeline improvements
- Deployment automation
- Monitoring and alerting enhancements
- Security improvements

### Contribution Workflow

1. **Check Existing Issues**: Look for existing issues or create a new one
2. **Discuss**: Comment on the issue to discuss your approach
3. **Fork & Branch**: Create a feature branch from `main`
4. **Develop**: Write code following our standards
5. **Test**: Ensure all tests pass and add new tests
6. **Document**: Update documentation as needed
7. **Submit**: Create a pull request

## Pull Request Process

### Before Submitting

- [ ] Code follows our style guidelines
- [ ] All tests pass (`npm test`)
- [ ] Code builds without errors (`npm run build`)
- [ ] Documentation is updated
- [ ] Commit messages follow our format
- [ ] No merge conflicts with main branch

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation update
- [ ] Performance improvement
- [ ] Other (please describe)

## Testing
- [ ] Unit tests added/updated
- [ ] Integration tests added/updated
- [ ] Manual testing completed

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or clearly documented)
```

### Review Process

1. **Automated Checks**: CI/CD pipeline runs tests and linting
2. **Code Review**: Maintainers review code quality and design
3. **Testing**: Reviewers test functionality
4. **Approval**: At least one maintainer approval required
5. **Merge**: Squash and merge to main branch

## Issue Guidelines

### Bug Reports

Use the bug report template and include:

```markdown
**Describe the Bug**
Clear description of what the bug is

**To Reproduce**
Steps to reproduce the behavior:
1. Go to '...'
2. Click on '....'
3. See error

**Expected Behavior**
What you expected to happen

**Environment**
- OS: [e.g. macOS, Windows, Linux]
- Node.js version: [e.g. 18.17.0]
- AWS Region: [e.g. us-east-1]
- LucidBI version: [e.g. 1.0.0]

**Additional Context**
Any other context about the problem
```

### Feature Requests

```markdown
**Feature Description**
Clear description of the feature

**Use Case**
Why is this feature needed?

**Proposed Solution**
How should this feature work?

**Alternatives Considered**
Other approaches you've considered

**Additional Context**
Any other context or screenshots
```

## Coding Standards

### TypeScript Guidelines

```typescript
// Use explicit types
interface AnalysisRequest {
  dataSources: DataSource[];
  businessContext: string;
}

// Use async/await over promises
async function analyzeData(request: AnalysisRequest): Promise<AnalysisResult> {
  try {
    const result = await performAnalysis(request);
    return result;
  } catch (error) {
    logger.error('Analysis failed:', error);
    throw new AnalysisError('Failed to analyze data', error);
  }
}

// Use proper error handling
class AnalysisError extends Error {
  constructor(message: string, public cause?: Error) {
    super(message);
    this.name = 'AnalysisError';
  }
}
```

### Code Style

- **Formatting**: Use Prettier (configured in `.prettierrc`)
- **Linting**: Use ESLint (configured in `.eslintrc.js`)
- **Naming**: Use camelCase for variables, PascalCase for classes
- **Comments**: Use JSDoc for public APIs

```typescript
/**
 * Calculates KPI values from raw data
 * @param kpis - Array of KPI definitions
 * @param timeRange - Time range for calculation
 * @returns Promise resolving to calculated KPI values
 */
async function calculateKPIs(
  kpis: KPI[], 
  timeRange: TimeRange
): Promise<KPIResult[]> {
  // Implementation
}
```

### File Organization

```
src/
├── agents/          # AI agents
├── tools/           # Analysis tools
├── types/           # TypeScript type definitions
├── utils/           # Utility functions
├── server/          # API server code
└── __tests__/       # Test files
```

### Import Guidelines

```typescript
// External imports first
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import express from 'express';

// Internal imports second
import { KPIEngine } from '../tools/kpi_engine';
import { AnalysisResult } from '../types';

// Type-only imports last
import type { Request, Response } from 'express';
```

## Testing

### Test Structure

```typescript
describe('KPIEngine', () => {
  let kpiEngine: KPIEngine;
  
  beforeEach(() => {
    kpiEngine = new KPIEngine();
  });
  
  describe('calculateKPIs', () => {
    it('should calculate revenue KPI correctly', async () => {
      // Arrange
      const kpis = [mockRevenueKPI];
      
      // Act
      const results = await kpiEngine.calculateKPIs(kpis);
      
      // Assert
      expect(results).toHaveLength(1);
      expect(results[0].currentValue).toBeGreaterThan(0);
    });
  });
});
```

### Test Categories

- **Unit Tests**: Test individual functions and classes
- **Integration Tests**: Test component interactions
- **E2E Tests**: Test complete workflows
- **Performance Tests**: Test system performance

### Running Tests

```bash
# All tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage

# Specific test file
npm test -- kpi_engine.test.ts
```

## Documentation

### Code Documentation

- Use JSDoc for all public APIs
- Include examples in documentation
- Document complex algorithms and business logic
- Keep README files up to date

### API Documentation

- Document all endpoints
- Include request/response examples
- Specify error codes and messages
- Provide authentication details

### Architecture Documentation

- Update architecture diagrams for significant changes
- Document design decisions
- Explain integration patterns
- Maintain deployment guides

## Release Process

### Version Numbering

We follow [Semantic Versioning](https://semver.org/):
- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Checklist

- [ ] All tests pass
- [ ] Documentation updated
- [ ] CHANGELOG.md updated
- [ ] Version bumped in package.json
- [ ] Git tag created
- [ ] Release notes prepared

## Getting Help

### Communication Channels

- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and ideas
- **Email**: maintainers@lucidbi.org

### Resources

- [Architecture Documentation](docs/architecture.md)
- [API Documentation](docs/api.md)
- [Demo Script](docs/demo_script.md)
- [Metric Catalog](docs/metric_catalog.yaml)

## Recognition

Contributors are recognized in:
- CHANGELOG.md for each release
- README.md contributors section
- Annual contributor highlights

## License

By contributing to LucidBI, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to LucidBI! 🚀