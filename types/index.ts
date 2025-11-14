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