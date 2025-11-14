import { describe, it, expect } from 'vitest';
import { 
  parseX402Error, 
  formatError, 
  createX402Handler
} from '../../src/index.js';
import type { ErrorContext } from '../../src/types.js';
import {
  insufficientFundsResponse,
  invalidSignatureResponse,
  paymentTimeoutResponse,
  paymentConflictResponse,
  networkCongestionResponse,
  unknown402Response,
  nonX402Response
} from '../fixtures/responses.js';

describe('parseX402Error', () => {
  it('should parse X402-001 INSUFFICIENT_FUNDS', async () => {
    const result = await parseX402Error(insufficientFundsResponse);
    
    expect(result).toEqual({
      code: 'X402-001',
      message: 'USDC balance too low on Base',
      severity: 'user',
      recoveryIntent: 'fund_wallet',
      raw: {
        error: 'insufficient_funds',
        required_amount: '1000000',
        current_balance: '500000',
        token: 'USDC'
      }
    });
  });

  it('should parse X402-002 INVALID_SIGNATURE', async () => {
    const result = await parseX402Error(invalidSignatureResponse);
    
    expect(result).toEqual({
      code: 'X402-002',
      message: 'Payment signature invalid or expired',
      severity: 'fatal',
      recoveryIntent: null,
      raw: {
        error: 'invalid_signature',
        signature: '0xdeadbeef',
        expiry: '1234567890'
      }
    });
  });

  it('should parse X402-003 PAYMENT_TIMEOUT', async () => {
    const result = await parseX402Error(paymentTimeoutResponse);
    
    expect(result).toEqual({
      code: 'X402-003',
      message: 'Invoice expired. Retry with new nonce.',
      severity: 'retryable',
      recoveryIntent: 'retry_with_nonce',
      raw: {
        error: 'payment_timeout',
        invoice_id: 'inv_123',
        expiry: '1234567890',
        current_time: '1234567900'
      }
    });
  });

  it('should parse X402-004 PAYMENT_CONFLICT', async () => {
    const result = await parseX402Error(paymentConflictResponse);
    
    expect(result).toEqual({
      code: 'X402-004',
      message: 'Concurrent payment attempt for same resource',
      severity: 'retryable',
      recoveryIntent: 'retry_with_backoff',
      raw: {
        error: 'payment_conflict',
        resource_id: 'res_456',
        conflicting_payment: 'pay_789'
      }
    });
  });

  it('should parse X402-005 NETWORK_CONGESTION', async () => {
    const result = await parseX402Error(networkCongestionResponse);
    
    expect(result).toEqual({
      code: 'X402-005',
      message: 'Base mempool congested. Auto-retry in progress.',
      severity: 'retryable',
      recoveryIntent: 'retry_later',
      raw: {
        error: 'network_congestion',
        network: 'base',
        gas_price: '50000000000',
        suggested_delay: '30'
      }
    });
  });

  it('should parse X402-999 UNKNOWN_402', async () => {
    const result = await parseX402Error(unknown402Response);
    
    expect(result).toEqual({
      code: 'X402-999',
      message: 'Unrecognized 402 response. Inspect raw headers/body.',
      severity: 'debug',
      recoveryIntent: null,
      raw: {
        error: 'unknown',
        details: 'Custom error details'
      }
    });
  });

  it('should return null for non-x402 response', async () => {
    const result = await parseX402Error(nonX402Response);
    expect(result).toBeNull();
  });
});

describe('formatError', () => {
  it('should format user severity error correctly', () => {
    const context: ErrorContext = {
      code: 'X402-001',
      message: 'Test message',
      severity: 'user',
      recoveryIntent: 'fund_wallet',
      raw: { test: 'data' }
    };

    const result = formatError(context);

    expect(result).toEqual({
      code: 'X402-001',
      message: 'Test message',
      severity: 'user',
      recoveryIntent: 'fund_wallet',
      shouldRetry: false,
      shouldStop: true,
      metadata: { test: 'data' }
    });
  });

  it('should format fatal severity error correctly', () => {
    const context: ErrorContext = {
      code: 'X402-002',
      message: 'Fatal error',
      severity: 'fatal',
      recoveryIntent: null
    };

    const result = formatError(context);

    expect(result).toEqual({
      code: 'X402-002',
      message: 'Fatal error',
      severity: 'fatal',
      recoveryIntent: null,
      shouldRetry: false,
      shouldStop: true,
      metadata: undefined
    });
  });

  it('should format retryable severity error correctly', () => {
    const context: ErrorContext = {
      code: 'X402-003',
      message: 'Retryable error',
      severity: 'retryable',
      recoveryIntent: 'retry_with_nonce'
    };

    const result = formatError(context);

    expect(result).toEqual({
      code: 'X402-003',
      message: 'Retryable error',
      severity: 'retryable',
      recoveryIntent: 'retry_with_nonce',
      shouldRetry: true,
      shouldStop: false,
      metadata: undefined
    });
  });

  it('should format debug severity error correctly', () => {
    const context: ErrorContext = {
      code: 'X402-999',
      message: 'Debug error',
      severity: 'debug',
      recoveryIntent: null
    };

    const result = formatError(context);

    expect(result).toEqual({
      code: 'X402-999',
      message: 'Debug error',
      severity: 'debug',
      recoveryIntent: null,
      shouldRetry: false,
      shouldStop: false,
      metadata: undefined
    });
  });
});

describe('createX402Handler', () => {
  it('should create handler with telemetry', async () => {
    const telemetryEvents: any[] = [];
    const telemetry = (event: any) => {
      telemetryEvents.push(event);
    };

    const handler = createX402Handler({ telemetry });

    const context = await handler.parse(insufficientFundsResponse);
    expect(context).toBeDefined();
    expect(context?.code).toBe('X402-001');

    const formatted = handler.format(context!);
    expect(formatted.shouldStop).toBe(true);

    // Check telemetry events
    expect(telemetryEvents).toHaveLength(2);
    expect(telemetryEvents[0].type).toBe('error_parsed');
    expect(telemetryEvents[0].code).toBe('X402-001');
    expect(telemetryEvents[1].type).toBe('recovery_suggested');
    expect(telemetryEvents[1].code).toBe('X402-001');
  });

  it('should create handler without telemetry', async () => {
    const handler = createX402Handler();

    const context = await handler.parse(insufficientFundsResponse);
    expect(context).toBeDefined();
    expect(context?.code).toBe('X402-001');

    const formatted = handler.format(context!);
    expect(formatted.shouldStop).toBe(true);
  });

  it('should handle all severity types correctly', async () => {
    const handler = createX402Handler();

    // Test user severity
    const userContext = await handler.parse(insufficientFundsResponse);
    const userFormatted = handler.format(userContext!);
    expect(userFormatted.shouldRetry).toBe(false);
    expect(userFormatted.shouldStop).toBe(true);

    // Test fatal severity
    const fatalContext = await handler.parse(invalidSignatureResponse);
    const fatalFormatted = handler.format(fatalContext!);
    expect(fatalFormatted.shouldRetry).toBe(false);
    expect(fatalFormatted.shouldStop).toBe(true);

    // Test retryable severity
    const retryableContext = await handler.parse(paymentTimeoutResponse);
    const retryableFormatted = handler.format(retryableContext!);
    expect(retryableFormatted.shouldRetry).toBe(true);
    expect(retryableFormatted.shouldStop).toBe(false);

    // Test debug severity
    const debugContext = await handler.parse(unknown402Response);
    const debugFormatted = handler.format(debugContext!);
    expect(debugFormatted.shouldRetry).toBe(false);
    expect(debugFormatted.shouldStop).toBe(false);
  });
});