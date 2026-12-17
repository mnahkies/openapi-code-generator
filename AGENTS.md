# Agent Guide

This document provides essential information for AI agents and developers working on the `@nahkies/openapi-code-generator` monorepo.

## Project Overview

This is a monorepo managed with `pnpm`. It produces a CLI tool for generating high-quality TypeScript client SDKs and server scaffolding from OpenAPI 3.0, 3.1, and TypeSpec specifications.

## Critical Constraints

- **Execution**: NEVER use `npx`. ALWAYS use `pnpm run <script>` or `pnpm exec <command>`.
- Treat the source specifications in `integration-tests-definitions/` as read-only.
- Regenerate files in `integration-tests/*/src/generated/` with `pnpm run integration:generate`. Changes produced by the generator are expected. Never edit these files by hand.
- Let TypeScript manage `tsconfig.tsbuildinfo` files. Never edit them by hand.

## Development Workflow

### Environment

- **Node.js**: >= 22.x (CI tests on 22.x and 24.x).
- **Package Manager**: `pnpm` (Corepack enabled).

### Verifying generator and runtime changes

After changing the generator or runtimes, run these commands in order from the repository root.

1. `pnpm run build` builds the CLI and runtimes so generation uses your latest changes.
2. `pnpm run test` runs the unit test suite, fastest validation check
3. `pnpm run integration:generate` regenerates the integration tests using the rebuilt CLI.
4. `pnpm run integration:validate` type-checks the regenerated integration tests.
5. `pnpm run e2e` generates, builds, and runs the end-to-end tests for each configured OpenAPI version.
6. `pnpm run lint` formats and lints the code.

Review the generated diff. If the output is wrong, fix the generator and repeat the workflow.

### Other common commands

- **Install**: `pnpm install`
- **Lint/Format**: `pnpm run lint` (uses Biome). For CI-style checks, use `pnpm run ci-lint`.
- **Unit Tests**: `pnpm run test` (uses Vitest). For coverage, use `pnpm run ci-test`.
- **Full Pipeline**: `pnpm run ci-pipeline` (runs all checks locally).

## Testing Standards

- **Unit Testing**: Tests are co-located with source code (`.spec.ts`).
- **Vitest Globals**: You MUST explicitly import Vitest globals in test files:

  ```typescript
  import {describe, expect, it} from "vitest"
  ```

## Project Structure

For a detailed overview of the system's design, internal patterns (such as Builders and the Intermediate Representation), and data flows, please refer to [docs/architecture.md](docs/architecture.md).

- `packages/*`: Implementation of the generator and its runtimes.
- `integration-tests-definitions`: OpenAPI/TypeSpec definitions for testing.
- `integration-tests`: Generated code from the above definitions.
- `scripts/`: Maintenance and CI/CD scripts.
- `e2e/`: End-to-end tests.
