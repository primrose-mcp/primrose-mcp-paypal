/**
 * PayPal MCP Server - Main Entry Point
 *
 * This file sets up the MCP server using Cloudflare's Agents SDK.
 * It supports both stateless (McpServer) and stateful (McpAgent) modes.
 *
 * MULTI-TENANT ARCHITECTURE:
 * Tenant credentials (PayPal API credentials) are parsed from request headers,
 * allowing a single server deployment to serve multiple customers.
 *
 * Required Headers:
 * - X-PayPal-Client-ID: PayPal API Client ID
 * - X-PayPal-Client-Secret: PayPal API Client Secret
 *
 * Optional Headers:
 * - X-PayPal-Sandbox: Set to "true" for sandbox environment (default: false)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { McpAgent } from 'agents/mcp';
import { createPayPalClient } from './client.js';
import {
  registerOrderTools,
  registerPaymentTools,
  registerPayoutTools,
  registerSubscriptionTools,
  registerInvoicingTools,
  registerDisputeTools,
  registerTransactionTools,
  registerProductTools,
  registerWebhookTools,
  registerTrackingTools,
} from './tools/index.js';
import {
  type Env,
  type TenantCredentials,
  parseTenantCredentials,
  validateCredentials,
} from './types/env.js';

// =============================================================================
// MCP Server Configuration
// =============================================================================

const SERVER_NAME = 'primrose-mcp-paypal';
const SERVER_VERSION = '1.0.0';

// =============================================================================
// MCP Agent (Stateful - uses Durable Objects)
// =============================================================================

/**
 * McpAgent provides stateful MCP sessions backed by Durable Objects.
 *
 * NOTE: For multi-tenant deployments, use the stateless mode (Option 2) instead.
 * The stateful McpAgent is better suited for single-tenant deployments where
 * credentials can be stored as wrangler secrets.
 *
 * @deprecated For multi-tenant support, use stateless mode with per-request credentials
 */
export class PayPalMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  async init() {
    throw new Error(
      'Stateful mode (McpAgent) is not supported for multi-tenant deployments. ' +
        'Use the stateless /mcp endpoint with X-PayPal-Client-ID and X-PayPal-Client-Secret headers instead.'
    );
  }
}

// =============================================================================
// Stateless MCP Server (Recommended - no Durable Objects needed)
// =============================================================================

/**
 * Creates a stateless MCP server instance with tenant-specific credentials.
 *
 * MULTI-TENANT: Each request provides credentials via headers, allowing
 * a single server deployment to serve multiple tenants.
 */
function createStatelessServer(credentials: TenantCredentials): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  // Create client with tenant-specific credentials
  const client = createPayPalClient(credentials);

  // Register all PayPal API tools
  registerOrderTools(server, client);
  registerPaymentTools(server, client);
  registerPayoutTools(server, client);
  registerSubscriptionTools(server, client);
  registerInvoicingTools(server, client);
  registerDisputeTools(server, client);
  registerTransactionTools(server, client);
  registerProductTools(server, client);
  registerWebhookTools(server, client);
  registerTrackingTools(server, client);

  // Test connection tool
  server.tool(
    'paypal_test_connection',
    'Test the connection to the PayPal API by generating an access token',
    {},
    async () => {
      try {
        const result = await client.testConnection();
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      } catch (error) {
        return {
          content: [
            {
              type: 'text',
              text: `Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            },
          ],
          isError: true,
        };
      }
    }
  );

  return server;
}

// =============================================================================
// Worker Export
// =============================================================================

export default {
  /**
   * Main fetch handler for the Worker
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === '/health') {
      return new Response(JSON.stringify({ status: 'ok', server: SERVER_NAME }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // ==========================================================================
    // Stateless MCP with Streamable HTTP (Recommended for multi-tenant)
    // ==========================================================================
    if (url.pathname === '/mcp' && request.method === 'POST') {
      // Parse tenant credentials from request headers
      const credentials = parseTenantCredentials(request);

      // Validate credentials are present
      try {
        validateCredentials(credentials);
      } catch (error) {
        return new Response(
          JSON.stringify({
            error: 'Unauthorized',
            message: error instanceof Error ? error.message : 'Invalid credentials',
            required_headers: ['X-PayPal-Client-ID', 'X-PayPal-Client-Secret'],
          }),
          {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }
        );
      }

      // Create server with tenant-specific credentials
      const server = createStatelessServer(credentials);

      // Import and use createMcpHandler for streamable HTTP
      const { createMcpHandler } = await import('agents/mcp');
      const handler = createMcpHandler(server);
      return handler(request, env, ctx);
    }

    // SSE endpoint for legacy clients
    if (url.pathname === '/sse') {
      return new Response('SSE endpoint requires Durable Objects. Enable in wrangler.jsonc.', {
        status: 501,
      });
    }

    // Default response
    return new Response(
      JSON.stringify({
        name: SERVER_NAME,
        version: SERVER_VERSION,
        description: 'Multi-tenant PayPal MCP Server',
        endpoints: {
          mcp: '/mcp (POST) - Streamable HTTP MCP endpoint',
          health: '/health - Health check',
        },
        authentication: {
          description: 'Pass PayPal API credentials via request headers',
          required_headers: {
            'X-PayPal-Client-ID': 'PayPal API Client ID',
            'X-PayPal-Client-Secret': 'PayPal API Client Secret',
          },
          optional_headers: {
            'X-PayPal-Sandbox': 'Set to "true" for sandbox environment (default: false)',
          },
        },
        available_tools: [
          // Orders
          'paypal_create_order',
          'paypal_get_order',
          'paypal_update_order',
          'paypal_authorize_order',
          'paypal_capture_order',
          // Payments
          'paypal_get_authorization',
          'paypal_capture_authorization',
          'paypal_reauthorize',
          'paypal_void_authorization',
          'paypal_get_capture',
          'paypal_refund_capture',
          'paypal_get_refund',
          // Payouts
          'paypal_create_payout',
          'paypal_get_payout_batch',
          'paypal_get_payout_item',
          'paypal_cancel_payout_item',
          // Plans
          'paypal_create_plan',
          'paypal_list_plans',
          'paypal_get_plan',
          'paypal_update_plan',
          'paypal_activate_plan',
          'paypal_deactivate_plan',
          'paypal_update_plan_pricing',
          // Subscriptions
          'paypal_create_subscription',
          'paypal_get_subscription',
          'paypal_update_subscription',
          'paypal_revise_subscription',
          'paypal_suspend_subscription',
          'paypal_activate_subscription',
          'paypal_cancel_subscription',
          'paypal_capture_subscription_payment',
          'paypal_list_subscription_transactions',
          // Invoicing
          'paypal_create_invoice',
          'paypal_list_invoices',
          'paypal_get_invoice',
          'paypal_update_invoice',
          'paypal_delete_invoice',
          'paypal_send_invoice',
          'paypal_send_invoice_reminder',
          'paypal_cancel_invoice',
          'paypal_record_invoice_payment',
          'paypal_delete_invoice_payment',
          'paypal_record_invoice_refund',
          'paypal_delete_invoice_refund',
          'paypal_search_invoices',
          'paypal_generate_invoice_number',
          'paypal_generate_invoice_qr_code',
          // Disputes
          'paypal_list_disputes',
          'paypal_get_dispute',
          'paypal_accept_dispute',
          'paypal_send_dispute_message',
          'paypal_make_dispute_offer',
          'paypal_escalate_dispute',
          'paypal_provide_dispute_evidence',
          'paypal_acknowledge_return_item',
          'paypal_appeal_dispute',
          // Transactions
          'paypal_list_transactions',
          'paypal_get_balances',
          // Products
          'paypal_create_product',
          'paypal_list_products',
          'paypal_get_product',
          'paypal_update_product',
          // Webhooks
          'paypal_create_webhook',
          'paypal_list_webhooks',
          'paypal_get_webhook',
          'paypal_update_webhook',
          'paypal_delete_webhook',
          'paypal_list_webhook_event_types',
          'paypal_list_webhook_events',
          'paypal_get_webhook_event',
          'paypal_resend_webhook_event',
          'paypal_verify_webhook_signature',
          'paypal_simulate_webhook_event',
          // Tracking
          'paypal_add_tracking',
          'paypal_add_tracking_batch',
          'paypal_get_tracking',
          'paypal_update_tracking',
          // Utility
          'paypal_test_connection',
        ],
      }),
      {
        headers: { 'Content-Type': 'application/json' },
      }
    );
  },
};
