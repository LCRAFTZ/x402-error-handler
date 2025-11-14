import { describe, it, expect } from 'vitest';
import { parseX402Error, formatError, createX402Handler } from '../../src/index.js';
import type { ErrorContext } from '../../src/types.js';

describe('Index Coverage Tests', () => {
  it('should export all required types and functions', async () => {
    // Test that parseX402Error function works
    const mockResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      json: async () => ({ test: 'data' })
    };

    const parseResult = await parseX402Error(mockResponse);
    expect(parseResult).toBeDefined();
    expect(parseResult?.code).toBe('X402-001');

    // Test that formatError function works
    if (parseResult) {
      const formatResult = formatError(parseResult);
      expect(formatResult).toBeDefined();
      expect(formatResult.code).toBe('X402-001');
    }
  });

  it('should handle createX402Handler with telemetry that emits events', async () => {
    const events: any[] = [];
    const telemetry = (event: any) => {
      events.push(event);
    };

    const handler = createX402Handler({ telemetry });
    
    const mockResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      json: async () => ({ test: 'data' })
    };

    const context = await handler.parse(mockResponse);
    expect(context).toBeDefined();
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe('error_parsed');

    if (context) {
      const formatted = handler.format(context);
      expect(formatted).toBeDefined();
      expect(events).toHaveLength(2);
      expect(events[1].type).toBe('recovery_suggested');
    }
  });

  it('should handle handler without telemetry (undefined)', async () => {
    const handler = createX402Handler();
    
    const mockResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      json: async () => ({ test: 'data' })
    };

    const context = await handler.parse(mockResponse);
    expect(context).toBeDefined();

    if (context) {
      const formatted = handler.format(context);
      expect(formatted).toBeDefined();
    }
  });

  it('should handle null parsed result in handler.parse', async () => {
    const handler = createX402Handler();
    
    const mockResponse = {
      headers: {
        get: () => null // No x402 headers
      },
      json: async () => ({})
    };

    const result = await handler.parse(mockResponse);
    expect(result).toBeNull();
  });

  it('should handle formatError with different severity types', () => {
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

  it('should handle telemetry with Date.now() call', async () => {
    const events: any[] = [];
    const telemetry = (event: any) => {
      events.push(event);
    };

    const handler = createX402Handler({ telemetry });
    
    const mockResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      json: async () => ({ test: 'data' })
    };

    const context = await handler.parse(mockResponse);
    expect(context).toBeDefined();
    
    if (context) {
      const beforeTime = Date.now();
      handler.format(context);
      const afterTime = Date.now();
      
      expect(events).toHaveLength(2);
      expect(events[1].timestamp).toBeGreaterThanOrEqual(beforeTime);
      expect(events[1].timestamp).toBeLessThanOrEqual(afterTime);
    }
  });
});