import { describe, it, expect } from 'vitest';
import { normalizeHeader, sanitizeCode, validateSeverity } from '../../src/utils/normalize.js';

describe('normalizeHeader', () => {
  it('should normalize header to lowercase and trim', () => {
    expect(normalizeHeader('X-X402-CODE')).toBe('x-x402-code');
    expect(normalizeHeader('  X-X402-MESSAGE  ')).toBe('x-x402-message');
    expect(normalizeHeader('x-x402-severity')).toBe('x-x402-severity');
  });

  it('should handle empty strings', () => {
    expect(normalizeHeader('')).toBe('');
    expect(normalizeHeader('   ')).toBe('');
  });
});

describe('sanitizeCode', () => {
  it('should sanitize code to uppercase and trim', () => {
    expect(sanitizeCode('x402-001')).toBe('X402-001');
    expect(sanitizeCode('  x402-999  ')).toBe('X402-999');
    expect(sanitizeCode('X402-CUSTOM')).toBe('X402-CUSTOM');
  });

  it('should handle empty strings', () => {
    expect(sanitizeCode('')).toBe('');
    expect(sanitizeCode('   ')).toBe('');
  });
});

describe('validateSeverity', () => {
  it('should validate valid severities', () => {
    expect(validateSeverity('fatal')).toBe('fatal');
    expect(validateSeverity('retryable')).toBe('retryable');
    expect(validateSeverity('user')).toBe('user');
    expect(validateSeverity('debug')).toBe('debug');
  });

  it('should handle case variations', () => {
    expect(validateSeverity('FATAL')).toBe('fatal');
    expect(validateSeverity('Retryable')).toBe('retryable');
    expect(validateSeverity('  USER  ')).toBe('user');
  });

  it('should default to debug for invalid severities', () => {
    expect(validateSeverity('invalid')).toBe('debug');
    expect(validateSeverity('unknown')).toBe('debug');
    expect(validateSeverity('')).toBe('debug');
    expect(validateSeverity('   ')).toBe('debug');
  });
});