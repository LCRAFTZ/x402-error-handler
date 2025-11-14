import type { ResponseLike } from '../../src/types.js';

export function createMockResponse(options: {
  headers?: Record<string, string>;
  body?: any;
  status?: number;
} = {}): ResponseLike {
  const headers = new Map<string, string>();
  
  // Populate headers map with both original and lowercase versions
  if (options.headers) {
    for (const [key, value] of Object.entries(options.headers)) {
      headers.set(key, value);
      headers.set(key.toLowerCase(), value);
    }
  }
  
  return {
    headers: {
      get(name: string): string | null {
        return headers.get(name) || null;
      }
    },
    async json() {
      return options.body || {};
    }
  };
}

// X402-001: INSUFFICIENT_FUNDS
export const insufficientFundsResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-001',
    'X-X402-Message': 'USDC balance too low on Base',
    'X-X402-Severity': 'user'
  },
  body: {
    error: 'insufficient_funds',
    required_amount: '1000000',
    current_balance: '500000',
    token: 'USDC'
  }
});

// X402-002: INVALID_SIGNATURE
export const invalidSignatureResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-002',
    'X-X402-Message': 'Payment signature invalid or expired',
    'X-X402-Severity': 'fatal'
  },
  body: {
    error: 'invalid_signature',
    signature: '0xdeadbeef',
    expiry: '1234567890'
  }
});

// X402-003: PAYMENT_TIMEOUT
export const paymentTimeoutResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-003',
    'X-X402-Message': 'Invoice expired. Retry with new nonce.',
    'X-X402-Severity': 'retryable'
  },
  body: {
    error: 'payment_timeout',
    invoice_id: 'inv_123',
    expiry: '1234567890',
    current_time: '1234567900'
  }
});

// X402-004: PAYMENT_CONFLICT
export const paymentConflictResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-004',
    'X-X402-Message': 'Concurrent payment attempt for same resource',
    'X-X402-Severity': 'retryable'
  },
  body: {
    error: 'payment_conflict',
    resource_id: 'res_456',
    conflicting_payment: 'pay_789'
  }
});

// X402-005: NETWORK_CONGESTION
export const networkCongestionResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-005',
    'X-X402-Message': 'Base mempool congested. Auto-retry in progress.',
    'X-X402-Severity': 'retryable'
  },
  body: {
    error: 'network_congestion',
    network: 'base',
    gas_price: '50000000000',
    suggested_delay: '30'
  }
});

// X402-999: UNKNOWN_402
export const unknown402Response = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-999',
    'X-X402-Message': 'Unrecognized 402 response. Inspect raw headers/body.',
    'X-X402-Severity': 'debug'
  },
  body: {
    error: 'unknown',
    details: 'Custom error details'
  }
});

// Non-x402 response (should return null)
export const nonX402Response = createMockResponse({
  headers: {
    'Content-Type': 'application/json',
    'X-Custom-Header': 'some-value'
  },
  body: {
    error: 'not_x402',
    message: 'This is not an x402 error'
  }
});

// Malformed x402 response (missing code)
export const malformedX402Response = createMockResponse({
  headers: {
    'X-X402-Message': 'Some message',
    'X-X402-Severity': 'user'
  },
  body: {
    error: 'malformed'
  }
});

// Case variation test
export const caseVariationResponse = createMockResponse({
  headers: {
    'x-x402-code': 'X402-001',
    'X-x402-message': 'USDC balance too low on Base',
    'x-X402-SEVERITY': 'user'
  },
  body: {
    error: 'case_test'
  }
});

// Custom unknown code
export const customUnknownResponse = createMockResponse({
  headers: {
    'X-X402-Code': 'X402-CUSTOM',
    'X-X402-Message': 'Custom error message',
    'X-X402-Severity': 'user'
  },
  body: {
    error: 'custom_unknown'
  }
});