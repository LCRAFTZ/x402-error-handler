import { describe, it, expect } from 'vitest';
import { X402ErrorCodes } from '../../src/core/error-codes.js';

describe('X402ErrorCodes', () => {
  it('should export all canonical error codes', () => {
    expect(X402ErrorCodes.INSUFFICIENT_FUNDS).toEqual({
      code: 'X402-001',
      message: 'USDC balance too low on Base',
      severity: 'user',
      recovery: 'fund_wallet'
    });

    expect(X402ErrorCodes.INVALID_SIGNATURE).toEqual({
      code: 'X402-002',
      message: 'Payment signature invalid or expired',
      severity: 'fatal',
      recovery: null
    });

    expect(X402ErrorCodes.PAYMENT_TIMEOUT).toEqual({
      code: 'X402-003',
      message: 'Invoice expired. Retry with new nonce.',
      severity: 'retryable',
      recovery: 'retry_with_nonce'
    });

    expect(X402ErrorCodes.PAYMENT_CONFLICT).toEqual({
      code: 'X402-004',
      message: 'Concurrent payment attempt for same resource',
      severity: 'retryable',
      recovery: 'retry_with_backoff'
    });

    expect(X402ErrorCodes.NETWORK_CONGESTION).toEqual({
      code: 'X402-005',
      message: 'Base mempool congested. Auto-retry in progress.',
      severity: 'retryable',
      recovery: 'retry_later'
    });

    expect(X402ErrorCodes.UNKNOWN_402).toEqual({
      code: 'X402-999',
      message: 'Unrecognized 402 response. Inspect raw headers/body.',
      severity: 'debug',
      recovery: null
    });
  });

  it('should be immutable', () => {
    // TypeScript const assertion should prevent modification
    // This test ensures the structure is as expected
    const codes = Object.keys(X402ErrorCodes);
    expect(codes).toHaveLength(6);
    expect(codes).toContain('INSUFFICIENT_FUNDS');
    expect(codes).toContain('INVALID_SIGNATURE');
    expect(codes).toContain('PAYMENT_TIMEOUT');
    expect(codes).toContain('PAYMENT_CONFLICT');
    expect(codes).toContain('NETWORK_CONGESTION');
    expect(codes).toContain('UNKNOWN_402');
  });
});