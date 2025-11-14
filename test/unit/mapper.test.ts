import { describe, it, expect } from 'vitest';
import { mapToErrorContext } from '../../src/core/mapper.js';
import { X402ErrorCodes } from '../../src/core/error-codes.js';
import type { ParsedX402Error } from '../../src/core/parser.js';

describe('mapToErrorContext', () => {
  it('should map known error code to canonical form', () => {
    const parsed: ParsedX402Error = {
      code: 'X402-001',
      message: 'Custom message',
      severity: 'debug',
      raw: { test: 'data' }
    };

    const result = mapToErrorContext(parsed);

    expect(result).toEqual({
      code: 'X402-001',
      message: 'Custom message', // Parsed message overrides canonical
      severity: 'debug', // Parsed severity overrides canonical
      recoveryIntent: 'fund_wallet',
      raw: { test: 'data' }
    });
  });

  it('should use canonical values when parsed values are missing', () => {
    const parsed: ParsedX402Error = {
      code: 'X402-002'
    };

    const result = mapToErrorContext(parsed);

    expect(result).toEqual({
      code: 'X402-002',
      message: 'Payment signature invalid or expired',
      severity: 'fatal',
      recoveryIntent: null,
      raw: undefined
    });
  });

  it('should map unknown codes to UNKNOWN_402', () => {
    const parsed: ParsedX402Error = {
      code: 'X402-CUSTOM',
      message: 'Custom error',
      severity: 'user'
    };

    const result = mapToErrorContext(parsed);

    expect(result).toEqual({
      code: 'X402-999',
      message: 'Custom error', // Parsed message is used
      severity: 'user', // Parsed severity is used
      recoveryIntent: null,
      raw: undefined
    });
  });

  it('should sanitize code input', () => {
    const parsed: ParsedX402Error = {
      code: ' x402-001 ', // With whitespace and different case
      message: 'Test'
    };

    const result = mapToErrorContext(parsed);

    expect(result.code).toBe('X402-001');
    expect(result.message).toBe('Test');
  });

  it('should handle all canonical error codes', () => {
    const codes = [
      'X402-001',
      'X402-002', 
      'X402-003',
      'X402-004',
      'X402-005',
      'X402-999'
    ];

    codes.forEach(code => {
      const parsed: ParsedX402Error = { code };
      const result = mapToErrorContext(parsed);
      
      expect(result.code).toBe(code);
      expect(result.severity).toBeDefined();
      expect(result.recoveryIntent).toBeDefined();
    });
  });

  it('should validate severity from parsed data', () => {
    const parsed: ParsedX402Error = {
      code: 'X402-001',
      severity: 'invalid_severity'
    };

    const result = mapToErrorContext(parsed);

    expect(result.severity).toBe('debug'); // Should default to debug for invalid severity
    expect(result.code).toBe('X402-001');
  });

  it('should handle missing code gracefully', () => {
    const parsed: ParsedX402Error = {
      message: 'Some message',
      severity: 'user'
    };

    const result = mapToErrorContext(parsed);

    expect(result.code).toBe('X402-999'); // Should default to unknown
    expect(result.message).toBe('Some message');
    expect(result.severity).toBe('user');
  });
});