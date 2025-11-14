import { describe, it, expect } from 'vitest';
import { parseX402Response } from '../../src/core/parser.js';
import {
  insufficientFundsResponse,
  nonX402Response,
  malformedX402Response,
  caseVariationResponse,
  customUnknownResponse
} from '../fixtures/responses.js';

describe('parseX402Response', () => {
  it('should parse valid x402 response with all headers', async () => {
    const result = await parseX402Response(insufficientFundsResponse);
    
    expect(result).toEqual({
      code: 'X402-001',
      message: 'USDC balance too low on Base',
      severity: 'user',
      raw: {
        error: 'insufficient_funds',
        required_amount: '1000000',
        current_balance: '500000',
        token: 'USDC'
      }
    });
  });

  it('should return null for non-x402 response', async () => {
    const result = await parseX402Response(nonX402Response);
    expect(result).toBeNull();
  });

  it('should handle malformed x402 response (missing code)', async () => {
    const result = await parseX402Response(malformedX402Response);
    
    expect(result).toEqual({
      code: undefined,
      message: 'Some message',
      severity: 'user',
      raw: { error: 'malformed' }
    });
  });

  it('should handle case variations in headers', async () => {
    const result = await parseX402Response(caseVariationResponse);
    
    expect(result).toEqual({
      code: 'X402-001',
      message: 'USDC balance too low on Base',
      severity: 'user',
      raw: { error: 'case_test' }
    });
  });

  it('should handle custom unknown codes', async () => {
    const result = await parseX402Response(customUnknownResponse);
    
    expect(result).toEqual({
      code: 'X402-CUSTOM',
      message: 'Custom error message',
      severity: 'user',
      raw: { error: 'custom_unknown' }
    });
  });

  it('should handle response with no JSON body', async () => {
    const responseWithoutBody = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          if (name.toLowerCase() === 'x-x402-message') return 'Test message';
          if (name.toLowerCase() === 'x-x402-severity') return 'user';
          return null;
        }
      },
      async json() {
        throw new Error('No JSON body');
      }
    };

    const result = await parseX402Response(responseWithoutBody);
    
    expect(result).toEqual({
      code: 'X402-001',
      message: 'Test message',
      severity: 'user',
      raw: undefined
    });
  });

  it('should handle response with only some headers', async () => {
    const partialResponse = {
      headers: {
        get: (name: string) => {
          if (name.toLowerCase() === 'x-x402-code') return 'X402-001';
          return null;
        }
      },
      async json() {
        return { test: 'data' };
      }
    };

    const result = await parseX402Response(partialResponse);
    
    expect(result).toEqual({
      code: 'X402-001',
      message: undefined,
      severity: undefined,
      raw: { test: 'data' }
    });
  });

  it('should return null for null response', async () => {
    const result = await parseX402Response(null as any);
    expect(result).toBeNull();
  });

  it('should return null for response without headers', async () => {
    const result = await parseX402Response({} as any);
    expect(result).toBeNull();
  });
});