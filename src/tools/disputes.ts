/**
 * Disputes Tools
 *
 * MCP tools for PayPal Disputes API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all dispute-related tools
 */
export function registerDisputeTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // List Disputes
  // ===========================================================================
  server.tool(
    'paypal_list_disputes',
    `List disputes with optional filtering.

Args:
  - start_time: Filter disputes created after this time (ISO 8601) (optional)
  - disputed_transaction_id: Filter by transaction ID (optional)
  - page_size: Number of disputes per page (optional)
  - next_page_token: Token for pagination (optional)
  - dispute_state: Filter by state (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of disputes.`,
    {
      start_time: z.string().optional().describe('Start time (ISO 8601)'),
      disputed_transaction_id: z.string().optional().describe('Transaction ID'),
      page_size: z.number().int().optional().describe('Items per page'),
      next_page_token: z.string().optional().describe('Pagination token'),
      dispute_state: z
        .enum([
          'REQUIRED_ACTION',
          'REQUIRED_OTHER_PARTY_ACTION',
          'UNDER_PAYPAL_REVIEW',
          'RESOLVED',
          'OPEN_INQUIRIES',
          'APPEALABLE',
        ])
        .optional()
        .describe('Dispute state filter'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({
      start_time,
      disputed_transaction_id,
      page_size,
      next_page_token,
      dispute_state,
      format,
    }) => {
      try {
        const result = await client.listDisputes({
          start_time,
          disputed_transaction_id,
          page_size,
          next_page_token,
          dispute_state,
        });
        return formatResponse(result, format, 'disputes');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Dispute
  // ===========================================================================
  server.tool(
    'paypal_get_dispute',
    `Get details of a dispute.

Args:
  - dispute_id: The dispute ID
  - format: Response format ('json' or 'markdown')

Returns:
  Dispute details including reason, status, and messages.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ dispute_id, format }) => {
      try {
        const dispute = await client.getDispute(dispute_id);
        return formatResponse(dispute, format, 'dispute');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Accept Dispute Claim
  // ===========================================================================
  server.tool(
    'paypal_accept_dispute',
    `Accept a dispute claim (liability). Refunds the disputed amount to the buyer.

Args:
  - dispute_id: The dispute ID to accept
  - note: Note about acceptance (optional)
  - accept_claim_reason: Reason for accepting (optional)
  - refund_currency_code: Currency for refund (optional)
  - refund_value: Refund amount (optional, defaults to disputed amount)

Returns:
  Updated dispute details.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      note: z.string().optional().describe('Acceptance note'),
      accept_claim_reason: z
        .enum([
          'DID_NOT_SHIP_ITEM',
          'TOO_TIME_CONSUMING',
          'LOST_IN_MAIL',
          'NOT_ABLE_TO_WIN',
          'COMPANY_POLICY',
          'REASON_NOT_SET',
        ])
        .optional()
        .describe('Reason for accepting'),
      refund_currency_code: z.string().optional().describe('Refund currency'),
      refund_value: z.string().optional().describe('Refund amount'),
    },
    async ({ dispute_id, note, accept_claim_reason, refund_currency_code, refund_value }) => {
      try {
        const result = await client.acceptDispute(dispute_id, {
          note,
          accept_claim_reason,
          refund_amount:
            refund_currency_code && refund_value
              ? { currency_code: refund_currency_code, value: refund_value }
              : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Dispute claim accepted', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Dispute Message
  // ===========================================================================
  server.tool(
    'paypal_send_dispute_message',
    `Send a message to the other party in a dispute.

Args:
  - dispute_id: The dispute ID
  - message: Message content (required)

Returns:
  Confirmation of message sent.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      message: z.string().describe('Message content'),
    },
    async ({ dispute_id, message }) => {
      try {
        const result = await client.sendDisputeMessage(dispute_id, message);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Message sent', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Make Dispute Offer
  // ===========================================================================
  server.tool(
    'paypal_make_dispute_offer',
    `Make a settlement offer to the buyer.

Args:
  - dispute_id: The dispute ID
  - note: Note about the offer (required)
  - offer_type: Type of offer (required)
  - offer_currency_code: Offer currency (required for REFUND types)
  - offer_value: Offer amount (required for REFUND types)

Returns:
  The offer details.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      note: z.string().describe('Offer note'),
      offer_type: z
        .enum(['REFUND', 'REFUND_WITH_RETURN', 'REFUND_WITH_REPLACEMENT', 'REPLACEMENT_WITHOUT_REFUND'])
        .describe('Offer type'),
      offer_currency_code: z.string().optional().describe('Offer currency'),
      offer_value: z.string().optional().describe('Offer amount'),
    },
    async ({ dispute_id, note, offer_type, offer_currency_code, offer_value }) => {
      try {
        const result = await client.makeDisputeOffer(dispute_id, {
          note,
          offer_type,
          offer_amount:
            offer_currency_code && offer_value
              ? { currency_code: offer_currency_code, value: offer_value }
              : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Offer made', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Escalate Dispute
  // ===========================================================================
  server.tool(
    'paypal_escalate_dispute',
    `Escalate a dispute to a PayPal claim.

Args:
  - dispute_id: The dispute ID to escalate
  - note: Note about escalation (required)

Returns:
  Updated dispute details.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      note: z.string().describe('Escalation note'),
    },
    async ({ dispute_id, note }) => {
      try {
        const result = await client.escalateDispute(dispute_id, note);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Dispute escalated', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Provide Dispute Evidence
  // ===========================================================================
  server.tool(
    'paypal_provide_dispute_evidence',
    `Provide evidence for a dispute.

Args:
  - dispute_id: The dispute ID
  - evidence_type: Type of evidence (optional)
  - notes: Evidence notes (optional)
  - tracking_number: Tracking number if applicable (optional)
  - carrier_name: Carrier name if applicable (optional)

Returns:
  Confirmation of evidence provided.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      evidence_type: z
        .enum([
          'PROOF_OF_FULFILLMENT',
          'PROOF_OF_REFUND',
          'PROOF_OF_DELIVERY_SIGNATURE',
          'PROOF_OF_RECEIPT_COPY',
          'RETURN_POLICY',
          'BILLING_AGREEMENT',
          'PROOF_OF_RESHIPMENT',
          'ITEM_DESCRIPTION',
          'POLICE_REPORT',
          'AFFIDAVIT',
          'PAID_WITH_OTHER_METHOD',
          'COPY_OF_CONTRACT',
          'TERMINAL_ATM_RECEIPT',
          'PRICE_DIFFERENCE_REASON',
          'SOURCE_CONVERSION_RATE',
          'BANK_STATEMENT',
          'CREDIT_DUE_REASON',
          'REQUEST_CREDIT_RECEIPT',
          'PROOF_OF_RETURN',
          'CREATE',
          'CHANGE_REASON',
          'OTHER',
        ])
        .optional()
        .describe('Evidence type'),
      notes: z.string().optional().describe('Evidence notes'),
      tracking_number: z.string().optional().describe('Tracking number'),
      carrier_name: z.string().optional().describe('Carrier name'),
    },
    async ({ dispute_id, evidence_type, notes, tracking_number, carrier_name }) => {
      try {
        const evidenceInfo: Record<string, unknown> = {};
        if (tracking_number || carrier_name) {
          evidenceInfo.tracking_info = [{ tracking_number, carrier_name }];
        }

        const result = await client.provideDisputeEvidence(dispute_id, {
          evidence_type,
          notes,
          evidence_info: Object.keys(evidenceInfo).length > 0 ? evidenceInfo : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Evidence provided', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Acknowledge Return Item
  // ===========================================================================
  server.tool(
    'paypal_acknowledge_return_item',
    `Acknowledge that a returned item was received.

Args:
  - dispute_id: The dispute ID
  - note: Acknowledgement note (required)
  - acknowledgement_type: Type of acknowledgement (required)

Returns:
  Updated dispute details.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      note: z.string().describe('Acknowledgement note'),
      acknowledgement_type: z
        .enum(['ITEM_RECEIVED', 'ITEM_NOT_RECEIVED'])
        .describe('Acknowledgement type'),
    },
    async ({ dispute_id, note, acknowledgement_type }) => {
      try {
        const result = await client.acknowledgeReturnItem(dispute_id, {
          note,
          acknowledgement_type,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Return acknowledged', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Appeal Dispute
  // ===========================================================================
  server.tool(
    'paypal_appeal_dispute',
    `Appeal a resolved dispute decision.

Args:
  - dispute_id: The dispute ID to appeal
  - appeal_reason: Reason for appeal (required)
  - notes: Additional notes (optional)

Returns:
  Appeal result.`,
    {
      dispute_id: z.string().describe('Dispute ID'),
      appeal_reason: z.string().describe('Reason for appeal'),
      notes: z.string().optional().describe('Additional notes'),
    },
    async ({ dispute_id, appeal_reason, notes }) => {
      try {
        const result = await client.appealDispute(dispute_id, {
          appeal_reason,
          notes,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Appeal submitted', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
