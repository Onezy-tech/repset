# Contributing to Repset

Thank you for your interest in contributing to Repset! This document provides guidelines and information for contributors.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct. Please treat all contributors with respect and create a welcoming environment for everyone.

## Getting Started

### Prerequisites

- Node.js 18.0 or higher
- npm or yarn
- PostgreSQL database
- Git

### Setup

1. Fork the repository
2. Clone your fork:
   ```bash
   git clone https://github.com/your-username/repset.git
   cd repset
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Set up environment variables:
   ```bash
   cp .env.example .env
   # Fill in your environment variables
   ```

5. Set up the database:
   ```bash
   npm run db:generate
   npm run db:push
   ```

6. Start the development server:
   ```bash
   npm run dev
   ```

## Development Workflow

### Branch Naming

Use descriptive branch names with prefixes:
- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Test additions/updates

Example: `feature/member-dashboard` or `fix/payment-validation`

### Making Changes

1. Create a new branch from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes following our coding standards
3. Test your changes thoroughly
4. Commit your changes with descriptive messages
5. Push to your fork and create a pull request

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Define proper types and interfaces
- Avoid `any` type when possible
- Use strict TypeScript configuration

### React/Next.js

- Use functional components with hooks
- Follow React best practices
- Use Next.js App Router conventions
- Implement proper error boundaries

### Styling

- Use Tailwind CSS for styling
- Follow the existing design system
- Ensure responsive design
- Use CSS variables for theming

### Code Quality

- Run ESLint and fix all warnings/errors:
  ```bash
  npm run lint:fix
  ```

- Format code with Prettier:
  ```bash
  npm run format
  ```

- Ensure type safety:
  ```bash
  npm run type-check
  ```

## Commit Guidelines

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

### Format
```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples
```
feat(auth): add social login with Google
fix(payments): resolve subscription renewal issue
docs: update API documentation
refactor(components): simplify button component
```

## Pull Request Process

### Before Submitting

1. Ensure all tests pass:
   ```bash
   npm run test
   ```

2. Run the full build:
   ```bash
   npm run build
   ```

3. Check for linting errors:
   ```bash
   npm run lint
   ```

4. Update documentation if needed

### PR Requirements

- Clear, descriptive title
- Detailed description of changes
- Link to related issues
- Screenshots for UI changes
- Updated tests if applicable

### Review Process

1. Automated checks must pass
2. Code review by maintainers
3. Address feedback promptly
4. Squash commits before merge

## Testing

### Running Tests

```bash
# Run all tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

### Writing Tests

- Write unit tests for utilities and hooks
- Write integration tests for API routes
- Write E2E tests for critical user flows
- Maintain good test coverage

### Test Structure

```typescript
describe('Component/Function Name', () => {
  it('should do something specific', () => {
    // Test implementation
  });
});
```

## Documentation

### Code Documentation

- Use JSDoc comments for functions and classes
- Document complex logic and algorithms
- Keep comments up-to-date with code changes

### API Documentation

- Document all API endpoints
- Include request/response examples
- Update OpenAPI/Swagger specs

### README Updates

- Update feature lists
- Keep installation instructions current
- Update screenshots and demos

## Getting Help

- Check existing issues and discussions
- Join our community Discord (if available)
- Ask questions in pull request comments
- Contact maintainers directly for urgent issues

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes for significant contributions
- Special mentions for outstanding contributions

Thank you for contributing to Repset! 🏋️‍♂️