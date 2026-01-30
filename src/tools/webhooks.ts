/**
 * Webhooks Tools
 *
 * MCP tools for PayPal Webhooks API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all webhook-related tools
 */
export function registerWebhookTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Create Webhook
  // ===========================================================================
  server.tool(
    'paypal_create_webhook',
    `Create a webhook to receive event notifications.

Args:
  - url: Webhook endpoint URL (required, must be HTTPS)
  - event_types: JSON array of event type names to subscribe to, e.g., ["PAYMENT.CAPTURE.COMPLETED", "PAYMENT.CAPTURE.DENIED"]

Returns:
  The created webhook with ID.`,
    {
      url: z.string().url().describe('Webhook URL (HTTPS required)'),
      event_types: z.string().describe('JSON array of event type names'),
    },
    async ({ url, event_types }) => {
      try {
        const eventTypes = JSON.parse(event_types).map((name: string) => ({ name }));
        const webhook = await client.createWebhook({ url, event_types: eventTypes });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Webhook created', webhook }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Webhooks
  // ===========================================================================
  server.tool(
    'paypal_list_webhooks',
    `List all webhooks for this application.

Args:
  - format: Response format ('json' or 'markdown')

Returns:
  List of webhooks with their URLs and event subscriptions.`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const webhooks = await client.listWebhooks();
        return formatResponse(webhooks, format, 'webhooks');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Webhook
  // ===========================================================================
  server.tool(
    'paypal_get_webhook',
    `Get details of a webhook.

Args:
  - webhook_id: The webhook ID
  - format: Response format ('json' or 'markdown')

Returns:
  Webhook details including URL and subscribed events.`,
    {
      webhook_id: z.string().describe('Webhook ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ webhook_id, format }) => {
      try {
        const webhook = await client.getWebhook(webhook_id);
        return formatResponse(webhook, format, 'webhook');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Webhook
  // ===========================================================================
  server.tool(
    'paypal_update_webhook',
    `Update a webhook with patch operations.

Args:
  - webhook_id: The webhook ID to update
  - op: Patch operation type
  - path: JSON Pointer path to update (e.g., '/url' or '/event_types')
  - value: New value as JSON string

Returns:
  The updated webhook.`,
    {
      webhook_id: z.string().describe('Webhook ID'),
      op: z.enum(['add', 'remove', 'replace']).describe('Patch operation'),
      path: z.string().describe('JSON Pointer path'),
      value: z.string().optional().describe('New value as JSON string'),
    },
    async ({ webhook_id, op, path, value }) => {
      try {
        const parsedValue = value ? JSON.parse(value) : undefined;
        const webhook = await client.updateWebhook(webhook_id, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Webhook updated', webhook }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Webhook
  // ===========================================================================
  server.tool(
    'paypal_delete_webhook',
    `Delete a webhook.

Args:
  - webhook_id: The webhook ID to delete

Returns:
  Confirmation of deletion.`,
    {
      webhook_id: z.string().describe('Webhook ID to delete'),
    },
    async ({ webhook_id }) => {
      try {
        await client.deleteWebhook(webhook_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Webhook deleted' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Webhook Event Types
  // ===========================================================================
  server.tool(
    'paypal_list_webhook_event_types',
    `List all available webhook event types.

Args:
  - format: Response format ('json' or 'markdown')

Returns:
  List of event types that can be subscribed to.`,
    {
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ format }) => {
      try {
        const eventTypes = await client.listWebhookEventTypes();
        return formatResponse(eventTypes, format, 'event_types');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Webhook Events
  // ===========================================================================
  server.tool(
    'paypal_list_webhook_events',
    `List webhook event notifications.

Args:
  - page_size: Number of events per page (optional)
  - start_time: Filter events after this time (ISO 8601) (optional)
  - end_time: Filter events before this time (ISO 8601) (optional)
  - transaction_id: Filter by transaction ID (optional)
  - event_type: Filter by event type (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  List of webhook events.`,
    {
      page_size: z.number().int().optional().describe('Items per page'),
      start_time: z.string().optional().describe('Start time (ISO 8601)'),
      end_time: z.string().optional().describe('End time (ISO 8601)'),
      transaction_id: z.string().optional().describe('Transaction ID filter'),
      event_type: z.string().optional().describe('Event type filter'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ page_size, start_time, end_time, transaction_id, event_type, format }) => {
      try {
        const events = await client.listWebhookEvents({
          page_size,
          start_time,
          end_time,
          transaction_id,
          event_type,
        });
        return formatResponse(events, format, 'webhook_events');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Webhook Event
  // ===========================================================================
  server.tool(
    'paypal_get_webhook_event',
    `Get details of a webhook event.

Args:
  - event_id: The event ID
  - format: Response format ('json' or 'markdown')

Returns:
  Event details including type, resource, and summary.`,
    {
      event_id: z.string().describe('Event ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ event_id, format }) => {
      try {
        const event = await client.getWebhookEvent(event_id);
        return formatResponse(event, format, 'webhook_event');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Resend Webhook Event
  // ===========================================================================
  server.tool(
    'paypal_resend_webhook_event',
    `Resend a webhook event notification.

Args:
  - event_id: The event ID to resend
  - webhook_ids: JSON array of webhook IDs to send to (optional, sends to all if not specified)

Returns:
  Confirmation of resend.`,
    {
      event_id: z.string().describe('Event ID to resend'),
      webhook_ids: z.string().optional().describe('JSON array of webhook IDs'),
    },
    async ({ event_id, webhook_ids }) => {
      try {
        const parsedWebhookIds = webhook_ids ? JSON.parse(webhook_ids) : undefined;
        const result = await client.resendWebhookEvent(event_id, parsedWebhookIds);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Event resent', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Verify Webhook Signature
  // ===========================================================================
  server.tool(
    'paypal_verify_webhook_signature',
    `Verify the signature of a webhook event.

Args:
  - auth_algo: The auth algorithm from header
  - cert_url: The certificate URL from header
  - transmission_id: The transmission ID from header
  - transmission_sig: The transmission signature from header
  - transmission_time: The transmission time from header
  - webhook_id: Your webhook ID
  - webhook_event: The full webhook event JSON

Returns:
  Verification status.`,
    {
      auth_algo: z.string().describe('Auth algorithm'),
      cert_url: z.string().describe('Certificate URL'),
      transmission_id: z.string().describe('Transmission ID'),
      transmission_sig: z.string().describe('Transmission signature'),
      transmission_time: z.string().describe('Transmission time'),
      webhook_id: z.string().describe('Your webhook ID'),
      webhook_event: z.string().describe('Full webhook event JSON'),
    },
    async ({
      auth_algo,
      cert_url,
      transmission_id,
      transmission_sig,
      transmission_time,
      webhook_id,
      webhook_event,
    }) => {
      try {
        const result = await client.verifyWebhookSignature({
          auth_algo,
          cert_url,
          transmission_id,
          transmission_sig,
          transmission_time,
          webhook_id,
          webhook_event: JSON.parse(webhook_event),
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                {
                  success: true,
                  verification_status: result.verification_status,
                  valid: result.verification_status === 'SUCCESS',
                },
                null,
                2
              ),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Simulate Webhook Event
  // ===========================================================================
  server.tool(
    'paypal_simulate_webhook_event',
    `Simulate a webhook event for testing.

Args:
  - webhook_id: The webhook ID to simulate for (optional)
  - url: URL to send simulated event to (optional if webhook_id provided)
  - event_type: Event type to simulate (required)
  - resource_version: API resource version (optional, default: '1.0')

Returns:
  The simulated event details.`,
    {
      webhook_id: z.string().optional().describe('Webhook ID'),
      url: z.string().optional().describe('Target URL'),
      event_type: z.string().describe('Event type to simulate'),
      resource_version: z.string().default('1.0').describe('Resource version'),
    },
    async ({ webhook_id, url, event_type, resource_version }) => {
      try {
        const result = await client.simulateWebhookEvent({
          webhook_id,
          url,
          event_type,
          resource_version,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Event simulated', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
