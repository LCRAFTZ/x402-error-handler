import { describe, it, expect } from 'vitest';
import { parseX402Error, formatError, createX402Handler } from '../../src/index.js';
import type { ErrorContext } from '../../src/types.js';

describe('Edge Cases and Full Coverage', () => {
  it('should handle null response in parseX402Error', async () => {
    const result = await parseX402Error(null as any);
    expect(result).toBeNull();
  });

  it('should handle response without headers in parseX402Error', async () => {
    const response = { json: async () => ({}) } as any;
    const result = await parseX402Error(response);
    expect(result).toBeNull();
  });

  it('should handle response with empty headers in parseX402Error', async () => {
    const response = {
      headers: { get: () => null },
      json: async () => ({})
    };
    const result = await parseX402Error(response);
    expect(result).toBeNull();
  });

  it('should handle handler with null telemetry', async () => {
    const handler = createX402Handler({ telemetry: null as any });
    
    const mockResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      json: async () => ({ test: 'data' })
    };

    const result = await handler.parse(mockResponse);
    expect(result).toBeDefined();
    expect(result?.code).toBe('X402-001');
  });

  it('should handle formatError with all severity types', () => {
    const severities: Array<'fatal' | 'retryable' | 'user' | 'debug'> = ['fatal', 'retryable', 'user', 'debug'];
    
    severities.forEach(severity => {
      const context: ErrorContext = {
        code: 'TEST-001',
        message: 'Test message',
        severity,
        recoveryIntent: null
      };

      const result = formatError(context);
      
      expect(result.code).toBe('TEST-001');
      expect(result.message).toBe('Test message');
      expect(result.severity).toBe(severity);
      
      if (severity === 'retryable') {
        expect(result.shouldRetry).toBe(true);
        expect(result.shouldStop).toBe(false);
      } else if (severity === 'fatal' || severity === 'user') {
        expect(result.shouldRetry).toBe(false);
        expect(result.shouldStop).toBe(true);
      } else if (severity === 'debug') {
        expect(result.shouldRetry).toBe(false);
        expect(result.shouldStop).toBe(false);
      }
    });
  });

  it('should handle formatError with undefined raw data', () => {
    const context: ErrorContext = {
      code: 'TEST-001',
      message: 'Test message',
      severity: 'user',
      recoveryIntent: 'fund_wallet'
    };

    const result = formatError(context);
    
    expect(result.metadata).toBeUndefined();
    expect(result.shouldRetry).toBe(false);
    expect(result.shouldStop).toBe(true);
  });

  it('should handle createX402Handler with undefined options', () => {
    const handler = createX402Handler(undefined);
    expect(handler).toBeDefined();
    expect(typeof handler.parse).toBe('function');
    expect(typeof handler.format).toBe('function');
  });

  it('should handle createX402Handler with empty options', () => {
    const handler = createX402Handler({});
    expect(handler).toBeDefined();
    expect(typeof handler.parse).toBe('function');
    expect(typeof handler.format).toBe('function');
  });

  it('should handle telemetry with metadata', async () => {
    const telemetryEvents: any[] = [];
    const telemetry = (event: any) => {
      telemetryEvents.push(event);
    };

    const handler = createX402Handler({ telemetry });
    
    const context: ErrorContext = {
      code: 'TEST-001',
      message: 'Test message',
      severity: 'user',
      recoveryIntent: 'fund_wallet',
      raw: { custom: 'data', number: 123 }
    };

    const formatted = handler.format(context);
    
    expect(telemetryEvents).toHaveLength(1);
    expect(telemetryEvents[0].type).toBe('recovery_suggested');
    expect(telemetryEvents[0].metadata).toEqual({ custom: 'data', number: 123 });
  });

  it('should handle parseX402Error with response that has no x402 headers', async () => {
    const response = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'content-type') return 'application/json';
          return null;
        }
      },
      json: async () => ({ error: 'not_x402' })
    };

    const result = await parseX402Error(response);
    expect(result).toBeNull();
  });
});