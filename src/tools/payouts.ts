/**
 * Payouts Tools
 *
 * MCP tools for PayPal Payouts API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all payout-related tools
 */
export function registerPayoutTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Create Payout
  // ===========================================================================
  server.tool(
    'paypal_create_payout',
    `Create a batch payout to send money to multiple recipients.

Args:
  - sender_batch_id: Unique ID for this batch (required)
  - email_subject: Subject of payout email (optional)
  - email_message: Message in payout email (optional)
  - recipients: JSON array of payout items with format:
    [{"recipient_type": "EMAIL", "receiver": "email@example.com", "amount": {"value": "10.00", "currency": "USD"}, "note": "optional note", "sender_item_id": "unique_id"}]

Returns:
  The created payout batch with batch ID and status.`,
    {
      sender_batch_id: z.string().describe('Unique batch ID'),
      email_subject: z.string().optional().describe('Email subject'),
      email_message: z.string().optional().describe('Email message'),
      recipients: z.string().describe('JSON array of payout items'),
    },
    async ({ sender_batch_id, email_subject, email_message, recipients }) => {
      try {
        const items = JSON.parse(recipients);
        const payout = await client.createPayout({
          sender_batch_header: {
            sender_batch_id,
            email_subject,
            email_message,
          },
          items,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Payout created', payout }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Payout Batch
  // ===========================================================================
  server.tool(
    'paypal_get_payout_batch',
    `Get details of a payout batch.

Args:
  - payout_batch_id: The payout batch ID
  - page: Page number for payout items (optional)
  - page_size: Number of items per page (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Batch details including status, amounts, and payout items.`,
    {
      payout_batch_id: z.string().describe('Payout batch ID'),
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ payout_batch_id, page, page_size, format }) => {
      try {
        const batch = await client.getPayoutBatch(payout_batch_id);
        return formatResponse(batch, format, 'payout');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Payout Item
  // ===========================================================================
  server.tool(
    'paypal_get_payout_item',
    `Get details of an individual payout item.

Args:
  - payout_item_id: The payout item ID
  - format: Response format ('json' or 'markdown')

Returns:
  Payout item details including status and recipient info.`,
    {
      payout_item_id: z.string().describe('Payout item ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ payout_item_id, format }) => {
      try {
        const item = await client.getPayoutItem(payout_item_id);
        return formatResponse(item, format, 'payout_item');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Cancel Payout Item
  // ===========================================================================
  server.tool(
    'paypal_cancel_payout_item',
    `Cancel an unclaimed payout item. Only works for items with status UNCLAIMED.

Args:
  - payout_item_id: The payout item ID to cancel

Returns:
  The cancelled payout item details.`,
    {
      payout_item_id: z.string().describe('Payout item ID to cancel'),
    },
    async ({ payout_item_id }) => {
      try {
        const item = await client.cancelPayoutItem(payout_item_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Payout item cancelled', item }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
