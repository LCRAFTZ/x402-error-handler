interface ResponseLike {
    headers: HeadersLike;
    json(): Promise<any>;
}
interface HeadersLike {
    get(name: string): string | null;
}
type Severity = 'fatal' | 'retryable' | 'user' | 'debug';
type RecoveryIntent = 'fund_wallet' | 'retry_with_nonce' | 'retry_with_backoff' | 'retry_later' | null;
interface ErrorContext {
    code: string;
    message: string;
    severity: Severity;
    recoveryIntent: RecoveryIntent;
    raw?: any;
}
interface FormattedError {
    code: string;
    message: string;
    severity: Severity;
    recoveryIntent: RecoveryIntent;
    shouldRetry: boolean;
    shouldStop: boolean;
    metadata?: Record<string, any>;
}
type TelemetryHook = (event: {
    type: 'error_parsed' | 'recovery_suggested';
    code: string;
    severity: string;
    timestamp: number;
    metadata?: Record<string, any>;
}) => void;
interface HandlerOptions {
    telemetry?: TelemetryHook;
}
interface X402Handler {
    parse(res: ResponseLike): Promise<ErrorContext | null>;
    format(ctx: ErrorContext): FormattedError;
}

declare const X402ErrorCodes: {
    readonly INSUFFICIENT_FUNDS: {
        readonly code: "X402-001";
        readonly message: "USDC balance too low on Base";
        readonly severity: "user";
        readonly recovery: "fund_wallet";
    };
    readonly INVALID_SIGNATURE: {
        readonly code: "X402-002";
        readonly message: "Payment signature invalid or expired";
        readonly severity: "fatal";
        readonly recovery: null;
    };
    readonly PAYMENT_TIMEOUT: {
        readonly code: "X402-003";
        readonly message: "Invoice expired. Retry with new nonce.";
        readonly severity: "retryable";
        readonly recovery: "retry_with_nonce";
    };
    readonly PAYMENT_CONFLICT: {
        readonly code: "X402-004";
        readonly message: "Concurrent payment attempt for same resource";
        readonly severity: "retryable";
        readonly recovery: "retry_with_backoff";
    };
    readonly NETWORK_CONGESTION: {
        readonly code: "X402-005";
        readonly message: "Base mempool congested. Auto-retry in progress.";
        readonly severity: "retryable";
        readonly recovery: "retry_later";
    };
    readonly UNKNOWN_402: {
        readonly code: "X402-999";
        readonly message: "Unrecognized 402 response. Inspect raw headers/body.";
        readonly severity: "debug";
        readonly recovery: null;
    };
};

declare function parseX402Error(res: ResponseLike): Promise<ErrorContext | null>;
declare function formatError(ctx: ErrorContext): FormattedError;
declare function createX402Handler(options?: HandlerOptions): X402Handler;

export { type ErrorContext, type FormattedError, type RecoveryIntent, type ResponseLike, type Severity, type TelemetryHook, X402ErrorCodes, type X402Handler, createX402Handler, formatError, parseX402Error };
