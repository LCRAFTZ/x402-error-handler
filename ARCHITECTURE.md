# x402-error-handler Architecture

## Design Justification

This library addresses a critical gap in the Web3 payment infrastructure: the lack of standardized, machine-actionable error handling for HTTP 402 Payment Required responses. Current implementations treat 402 errors as opaque failures, forcing developers to implement ad-hoc parsing and recovery logic. This library provides the missing protocol layer that transforms chaotic 402 responses into deterministic, actionable error events.

## Core Principles

1. **Protocol-Grade Correctness**: Every error must be parseable into a canonical form with deterministic recovery paths
2. **Zero Runtime Dependencies**: Pure TypeScript implementation for maximum compatibility and minimal attack surface
3. **Machine-First Design**: Errors are designed for autonomous agents, not human readability
4. **Immutable Error Codes**: The six canonical codes are fixed and cannot be extended or modified
5. **Deterministic Behavior**: Same input always produces same output, regardless of environment

## Architecture Overview

```
Input (HTTP 402 Response) → Parser → Error Mapper → Error Context → Handler → Actionable Output
                                    ↓
                              Telemetry (Opt-in)
```

## Component Design

### 1. Parser (`src/core/parser.ts`)
- **Purpose**: Extract x402 error metadata from HTTP responses
- **Input**: `ResponseLike` (minimal interface compatible with fetch Response)
- **Output**: Raw error data object or null
- **Responsibilities**:
  - Parse x402-specific headers (`X-X402-Code`, `X-X402-Message`, etc.)
  - Extract JSON body when present
  - Normalize header casing (HTTP headers are case-insensitive)
  - Return null for non-x402 responses

### 2. Error Codes (`src/core/error-codes.ts`)
- **Purpose**: Define the canonical error code registry
- **Design**: Const assertion for compile-time immutability
- **Structure**:
  ```typescript
  export const X402ErrorCodes = {
    INSUFFICIENT_FUNDS: {
      code: 'X402-001',
      message: 'USDC balance too low on Base',
      severity: 'user',
      recovery: 'fund_wallet'
    },
    // ... five more codes
  } as const;
  ```

### 3. Mapper (`src/core/mapper.ts`)
- **Purpose**: Transform parsed data into canonical error contexts
- **Logic**:
  - Match parsed code against canonical registry
  - Fall back to UNKNOWN_402 for unrecognized codes
  - Enforce severity-based behavior constraints
  - Generate appropriate recovery actions

### 4. Normalizer (`src/utils/normalize.ts`)
- **Purpose**: Utility functions for data transformation
- **Functions**:
  - `normalizeHeader(header: string): string`
  - `sanitizeCode(code: string): string`
  - `validateSeverity(severity: string): Severity`

### 5. Handler (`src/index.ts`)
- **Purpose**: Main API surface
- **Functions**:
  - `parseX402Error(res: ResponseLike): ErrorContext | null`
  - `formatError(ctx: ErrorContext): FormattedError`
  - `createX402Handler(options?: HandlerOptions): X402Handler`

## Type System

### Core Types (`types/index.ts`)
```typescript
export interface ResponseLike {
  headers: HeadersLike;
  json(): Promise<any>;
}

export interface HeadersLike {
  get(name: string): string | null;
}

export type Severity = 'fatal' | 'retryable' | 'user' | 'debug';
export type RecoveryIntent = 'fund_wallet' | 'retry_with_nonce' | 'retry_with_backoff' | 'retry_later' | null;

export interface ErrorContext {
  code: string;
  message: string;
  severity: Severity;
  recoveryIntent: RecoveryIntent;
  raw?: any;
}

export interface FormattedError {
  code: string;
  message: string;
  severity: Severity;
  recoveryIntent: RecoveryIntent;
  shouldRetry: boolean;
  shouldStop: boolean;
  metadata?: Record<string, any>;
}

export type TelemetryHook = (event: {
  type: 'error_parsed' | 'recovery_suggested';
  code: string;
  severity: string;
  timestamp: number;
  metadata?: Record<string, any>;
}) => void;

export interface HandlerOptions {
  telemetry?: TelemetryHook;
}

export interface X402Handler {
  parse(res: ResponseLike): Promise<ErrorContext | null>;
  format(ctx: ErrorContext): FormattedError;
}
```

## Error Flow Logic

### Severity-Based Behavior Matrix
| Severity | shouldRetry | shouldStop | Action Required |
|----------|-------------|------------|-----------------|
| fatal | false | true | Stop immediately |
| retryable | true | false | Retry with backoff |
| user | false | true | Wallet action needed |
| debug | false | false | Log and continue |

### Recovery Intent Mapping
- `fund_wallet`: User must add funds to wallet
- `retry_with_nonce`: Generate new nonce and retry
- `retry_with_backoff`: Implement exponential backoff
- `retry_later`: Simple retry after delay
- `null`: No automated recovery possible

## Testing Strategy

### Fixture-Based Testing
- Real x402 HTTP response fixtures
- Edge cases: malformed headers, missing fields, mixed casing
- Cross-platform compatibility (Node.js, Bun, browser)

### Coverage Requirements
- ≥95% line coverage
- 100% branch coverage for critical paths
- Property-based testing for parser robustness

## Bundle Optimization

### Size Constraints
- Target: <3KB min+gzip
- Techniques:
  - Tree-shakeable exports
  - Minimal runtime overhead
  - Const assertions for compile-time optimization

### Compatibility Matrix
- Node.js ≥18 (ESM)
- Bun (ESM)
- Modern browsers (ESM)
- TypeScript ≥5.0

## Security Considerations

1. **No Network Calls**: All parsing is local
2. **No Wallet Assumptions**: No private key handling
3. **No Dynamic Code**: No eval or dynamic imports
4. **Input Sanitization**: All external data is sanitized
5. **Immutable Constants**: Error codes cannot be modified at runtime

## Future Extensibility

The architecture is intentionally closed to extension:
- No plugin system
- No custom error codes
- No dynamic severity levels
- No runtime configuration of error codes

This ensures protocol stability and prevents fragmentation of the x402 error standard.