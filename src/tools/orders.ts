/**
 * Orders Tools
 *
 * MCP tools for PayPal Orders API v2.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all order-related tools
 */
export function registerOrderTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Create Order
  // ===========================================================================
  server.tool(
    'paypal_create_order',
    `Create a new PayPal order for payment processing.

Args:
  - intent: Payment intent - 'CAPTURE' for immediate capture or 'AUTHORIZE' for authorization
  - currency_code: ISO 4217 currency code (e.g., 'USD', 'EUR')
  - value: Order amount as string (e.g., '100.00')
  - description: Description of the purchase (optional)
  - reference_id: Merchant reference ID for the purchase unit (optional)
  - return_url: URL to redirect after payment approval (optional)
  - cancel_url: URL to redirect if payment cancelled (optional)

Returns:
  The created order with ID and approval links.`,
    {
      intent: z.enum(['CAPTURE', 'AUTHORIZE']).describe('Payment intent'),
      currency_code: z.string().default('USD').describe('ISO 4217 currency code'),
      value: z.string().describe('Amount value as string'),
      description: z.string().optional().describe('Purchase description'),
      reference_id: z.string().optional().describe('Merchant reference ID'),
      return_url: z.string().optional().describe('Return URL after approval'),
      cancel_url: z.string().optional().describe('Cancel URL'),
    },
    async ({ intent, currency_code, value, description, reference_id, return_url, cancel_url }) => {
      try {
        const order = await client.createOrder({
          intent,
          purchase_units: [
            {
              amount: { currency_code, value },
              description,
              reference_id,
            },
          ],
          payment_source: undefined,
          application_context:
            return_url || cancel_url
              ? {
                  return_url,
                  cancel_url,
                }
              : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Order created', order }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Order
  // ===========================================================================
  server.tool(
    'paypal_get_order',
    `Get details of a PayPal order by ID.

Args:
  - order_id: The PayPal order ID
  - format: Response format ('json' or 'markdown')

Returns:
  Complete order details including status, amounts, and payment info.`,
    {
      order_id: z.string().describe('PayPal order ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ order_id, format }) => {
      try {
        const order = await client.getOrder(order_id);
        return formatResponse(order, format, 'order');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Order
  // ===========================================================================
  server.tool(
    'paypal_update_order',
    `Update a PayPal order with patch operations.

Args:
  - order_id: The PayPal order ID to update
  - op: Patch operation type
  - path: JSON Pointer path to update (e.g., '/purchase_units/@reference_id==\\'default\\'/amount')
  - value: New value for the path (as JSON string)

Returns:
  Confirmation of update.`,
    {
      order_id: z.string().describe('PayPal order ID'),
      op: z.enum(['add', 'remove', 'replace']).describe('Patch operation'),
      path: z.string().describe('JSON Pointer path'),
      value: z.string().optional().describe('New value as JSON string'),
    },
    async ({ order_id, op, path, value }) => {
      try {
        const parsedValue = value ? JSON.parse(value) : undefined;
        await client.updateOrder(order_id, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Order updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Authorize Order
  // ===========================================================================
  server.tool(
    'paypal_authorize_order',
    `Authorize payment for an approved order. Use for orders with intent='AUTHORIZE'.

Args:
  - order_id: The PayPal order ID to authorize

Returns:
  The order with authorization details.`,
    {
      order_id: z.string().describe('PayPal order ID'),
    },
    async ({ order_id }) => {
      try {
        const order = await client.authorizeOrder(order_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Order authorized', order }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Capture Order
  // ===========================================================================
  server.tool(
    'paypal_capture_order',
    `Capture payment for an approved order. Use for orders with intent='CAPTURE'.

Args:
  - order_id: The PayPal order ID to capture

Returns:
  The order with capture details.`,
    {
      order_id: z.string().describe('PayPal order ID'),
    },
    async ({ order_id }) => {
      try {
        const order = await client.captureOrder(order_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Order captured', order }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
