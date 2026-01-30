/**
 * Tracking Tools
 *
 * MCP tools for PayPal Shipment Tracking API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all tracking-related tools
 */
export function registerTrackingTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Add Tracking
  // ===========================================================================
  server.tool(
    'paypal_add_tracking',
    `Add tracking information for a captured payment.

Args:
  - transaction_id: The PayPal transaction/capture ID (required)
  - tracking_number: Carrier tracking number (required)
  - carrier: Carrier name (required, e.g., 'UPS', 'FEDEX', 'USPS', 'DHL')
  - carrier_name_other: Custom carrier name if carrier is 'OTHER' (optional)
  - status: Tracking status - 'SHIPPED', 'ON_HOLD', 'DELIVERED', 'CANCELLED' (required)
  - notify_buyer: Send tracking notification to buyer (default: true)
  - shipment_date: Date of shipment (optional)

Returns:
  The tracking information.`,
    {
      transaction_id: z.string().describe('Transaction/capture ID'),
      tracking_number: z.string().describe('Tracking number'),
      carrier: z.string().describe('Carrier code (UPS, FEDEX, USPS, DHL, etc.)'),
      carrier_name_other: z.string().optional().describe('Custom carrier name'),
      status: z.enum(['SHIPPED', 'ON_HOLD', 'DELIVERED', 'CANCELLED']).describe('Tracking status'),
      notify_buyer: z.boolean().default(true).describe('Notify buyer'),
      shipment_date: z.string().optional().describe('Shipment date'),
    },
    async ({
      transaction_id,
      tracking_number,
      carrier,
      carrier_name_other,
      status,
      notify_buyer,
      shipment_date,
    }) => {
      try {
        const result = await client.addTracking({
          transaction_id,
          tracking_number,
          carrier,
          carrier_name_other,
          status,
          notify_buyer,
          shipment_date,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Tracking added', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Add Tracking Batch
  // ===========================================================================
  server.tool(
    'paypal_add_tracking_batch',
    `Add tracking information for multiple shipments in a batch.

Args:
  - trackers: JSON array of tracking objects with format:
    [{"transaction_id": "...", "tracking_number": "...", "carrier": "UPS", "status": "SHIPPED"}]

Returns:
  Batch result with success/failure for each tracker.`,
    {
      trackers: z.string().describe('JSON array of tracker objects'),
    },
    async ({ trackers }) => {
      try {
        const result = await client.addTrackingBatch(JSON.parse(trackers));
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Batch tracking added', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Tracking
  // ===========================================================================
  server.tool(
    'paypal_get_tracking',
    `Get tracking information for a transaction.

Args:
  - transaction_id: The PayPal transaction/capture ID
  - tracking_number: The tracking number
  - format: Response format ('json' or 'markdown')

Returns:
  Tracking details including status and carrier.`,
    {
      transaction_id: z.string().describe('Transaction ID'),
      tracking_number: z.string().describe('Tracking number'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ transaction_id, tracking_number, format }) => {
      try {
        const tracker = await client.getTracking(transaction_id, tracking_number);
        return formatResponse(tracker, format, 'tracking');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Tracking
  // ===========================================================================
  server.tool(
    'paypal_update_tracking',
    `Update tracking information for a shipment.

Args:
  - transaction_id: The PayPal transaction/capture ID (required)
  - tracking_number: The tracking number (required)
  - carrier: New carrier code (optional)
  - carrier_name_other: Custom carrier name (optional)
  - status: New tracking status (optional)
  - notify_buyer: Send update notification (optional)

Returns:
  Confirmation of update.`,
    {
      transaction_id: z.string().describe('Transaction ID'),
      tracking_number: z.string().describe('Tracking number'),
      carrier: z.string().optional().describe('Carrier code'),
      carrier_name_other: z.string().optional().describe('Custom carrier name'),
      status: z.enum(['SHIPPED', 'ON_HOLD', 'DELIVERED', 'CANCELLED']).optional().describe('Status'),
      notify_buyer: z.boolean().optional().describe('Notify buyer'),
    },
    async ({ transaction_id, tracking_number, carrier, carrier_name_other, status, notify_buyer }) => {
      try {
        await client.updateTracking(transaction_id, tracking_number, {
          carrier,
          carrier_name_other,
          status,
          notify_buyer,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Tracking updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
