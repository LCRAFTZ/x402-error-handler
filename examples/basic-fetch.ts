import { parseX402Error, formatError, createX402Handler } from 'x402-error-handler';

// Example 1: Basic usage with fetch
async function fetchWithX402Handling(url: string) {
  try {
    const response = await fetch(url);
    
    if (response.status === 402) {
      const errorContext = await parseX402Error(response);
      
      if (errorContext) {
        const formatted = formatError(errorContext);
        
        console.log('X402 Error:', {
          code: formatted.code,
          message: formatted.message,
          severity: formatted.severity,
          shouldRetry: formatted.shouldRetry,
          shouldStop: formatted.shouldStop,
          recoveryIntent: formatted.recoveryIntent
        });
        
        // Handle based on severity
        if (formatted.shouldStop) {
          if (formatted.severity === 'user') {
            // Show user action required UI
            console.log('User action required:', formatted.recoveryIntent);
          } else if (formatted.severity === 'fatal') {
            // Stop processing
            throw new Error(`Fatal payment error: ${formatted.message}`);
          }
        } else if (formatted.shouldRetry) {
          // Implement retry logic with appropriate backoff
          console.log('Retrying with intent:', formatted.recoveryIntent);
        }
        
        return null; // Or handle appropriately
      }
    }
    
    return response;
  } catch (error) {
    console.error('Request failed:', error);
    throw error;
  }
}

// Example 2: Using handler with telemetry
async function fetchWithTelemetry(url: string) {
  const telemetryEvents: any[] = [];
  
  const handler = createX402Handler({
    telemetry: (event) => {
      telemetryEvents.push(event);
      console.log('Telemetry:', event);
    }
  });
  
  const response = await fetch(url);
  
  if (response.status === 402) {
    const errorContext = await handler.parse(response);
    
    if (errorContext) {
      const formatted = handler.format(errorContext);
      
      // Process telemetry data
      console.log('Total events:', telemetryEvents.length);
      
      return formatted;
    }
  }
  
  return response;
}

// Example 3: Handling specific error codes
async function handleInsufficientFunds(url: string) {
  const response = await fetch(url);
  
  if (response.status === 402) {
    const errorContext = await parseX402Error(response);
    
    if (errorContext?.code === 'X402-001') {
      // Handle insufficient funds specifically
      console.log('Insufficient funds detected');
      console.log('Required action:', errorContext.recoveryIntent);
      
      // Could trigger wallet funding UI
      return { success: false, reason: 'insufficient_funds' };
    }
  }
  
  return { success: true, data: await response.json() };
}

// Usage examples
if (typeof window !== 'undefined') {
  // Browser environment
  fetchWithX402Handling('https://api.example.com/paid-endpoint')
    .then(result => console.log('Result:', result))
    .catch(error => console.error('Error:', error));
} else {
  // Node.js environment
  const testResponses = async () => {
    // Test with mock responses
    const mockResponse = {
      status: 402,
      headers: {
        get: (name: string) => {
          const headers: Record<string, string> = {
            'X-X402-Code': 'X402-001',
            'X-X402-Message': 'USDC balance too low on Base',
            'X-X402-Severity': 'user'
          };
          return headers[name] || headers[name.toLowerCase()] || null;
        }
      },
      json: async () => ({ error: 'insufficient_funds' })
    };
    
    const errorContext = await parseX402Error(mockResponse as any);
    if (errorContext) {
      console.log('Parsed error:', errorContext);
      const formatted = formatError(errorContext);
      console.log('Formatted error:', formatted);
    }
  };
  
  testResponses();
}