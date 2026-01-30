/**
 * Payments Tools
 *
 * MCP tools for PayPal Payments API v2 (authorizations, captures, refunds).
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all payment-related tools
 */
export function registerPaymentTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Get Authorization
  // ===========================================================================
  server.tool(
    'paypal_get_authorization',
    `Get details of an authorization by ID.

Args:
  - authorization_id: The PayPal authorization ID
  - format: Response format ('json' or 'markdown')

Returns:
  Authorization details including status, amount, and expiration.`,
    {
      authorization_id: z.string().describe('PayPal authorization ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ authorization_id, format }) => {
      try {
        const auth = await client.getAuthorization(authorization_id);
        return formatResponse(auth, format, 'authorization');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Capture Authorization
  // ===========================================================================
  server.tool(
    'paypal_capture_authorization',
    `Capture an authorized payment.

Args:
  - authorization_id: The authorization ID to capture
  - currency_code: Currency for capture amount (optional, uses auth currency if not provided)
  - value: Amount to capture as string (optional, captures full amount if not provided)
  - final_capture: Whether this is the final capture (default: true)
  - note_to_payer: Note to the payer (optional)
  - invoice_id: Merchant invoice ID (optional)

Returns:
  The capture details.`,
    {
      authorization_id: z.string().describe('Authorization ID to capture'),
      currency_code: z.string().optional().describe('Currency code'),
      value: z.string().optional().describe('Amount to capture'),
      final_capture: z.boolean().default(true).describe('Is this the final capture'),
      note_to_payer: z.string().optional().describe('Note to payer'),
      invoice_id: z.string().optional().describe('Invoice ID'),
    },
    async ({ authorization_id, currency_code, value, final_capture, note_to_payer, invoice_id }) => {
      try {
        const capture = await client.captureAuthorization(authorization_id, {
          amount: currency_code && value ? { currency_code, value } : undefined,
          final_capture,
          note_to_payer,
          invoice_id,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'Authorization captured', capture },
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
  // Reauthorize
  // ===========================================================================
  server.tool(
    'paypal_reauthorize',
    `Reauthorize an authorization that is about to expire. Can only be done within 3 days of expiration.

Args:
  - authorization_id: The authorization ID to reauthorize
  - currency_code: Currency code for the reauthorization amount (optional)
  - value: Amount for reauthorization (optional)

Returns:
  The new authorization details.`,
    {
      authorization_id: z.string().describe('Authorization ID to reauthorize'),
      currency_code: z.string().optional().describe('Currency code'),
      value: z.string().optional().describe('Amount value'),
    },
    async ({ authorization_id, currency_code, value }) => {
      try {
        const auth = await client.reauthorize(authorization_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Reauthorized', authorization: auth }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Void Authorization
  // ===========================================================================
  server.tool(
    'paypal_void_authorization',
    `Void an authorization. Releases the held funds back to the payer.

Args:
  - authorization_id: The authorization ID to void

Returns:
  Confirmation of void.`,
    {
      authorization_id: z.string().describe('Authorization ID to void'),
    },
    async ({ authorization_id }) => {
      try {
        await client.voidAuthorization(authorization_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Authorization voided' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Capture
  // ===========================================================================
  server.tool(
    'paypal_get_capture',
    `Get details of a captured payment.

Args:
  - capture_id: The PayPal capture ID
  - format: Response format ('json' or 'markdown')

Returns:
  Capture details including status, amount, and seller protection.`,
    {
      capture_id: z.string().describe('PayPal capture ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ capture_id, format }) => {
      try {
        const capture = await client.getCapture(capture_id);
        return formatResponse(capture, format, 'capture');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Refund Capture
  // ===========================================================================
  server.tool(
    'paypal_refund_capture',
    `Refund a captured payment, either partially or fully.

Args:
  - capture_id: The capture ID to refund
  - currency_code: Currency for refund amount (optional, uses capture currency if not provided)
  - value: Amount to refund as string (optional, refunds full amount if not provided)
  - note_to_payer: Note to the payer about the refund (optional)
  - invoice_id: Merchant invoice ID (optional)

Returns:
  The refund details.`,
    {
      capture_id: z.string().describe('Capture ID to refund'),
      currency_code: z.string().optional().describe('Currency code'),
      value: z.string().optional().describe('Amount to refund'),
      note_to_payer: z.string().optional().describe('Note to payer'),
      invoice_id: z.string().optional().describe('Invoice ID'),
    },
    async ({ capture_id, currency_code, value, note_to_payer, invoice_id }) => {
      try {
        const refund = await client.refundCapture(capture_id, {
          amount: currency_code && value ? { currency_code, value } : undefined,
          note_to_payer,
          invoice_id,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Refund processed', refund }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Refund
  // ===========================================================================
  server.tool(
    'paypal_get_refund',
    `Get details of a refund.

Args:
  - refund_id: The PayPal refund ID
  - format: Response format ('json' or 'markdown')

Returns:
  Refund details including status and amount.`,
    {
      refund_id: z.string().describe('PayPal refund ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ refund_id, format }) => {
      try {
        const refund = await client.getRefund(refund_id);
        return formatResponse(refund, format, 'refund');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
