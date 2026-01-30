/**
 * Invoicing Tools
 *
 * MCP tools for PayPal Invoicing API v2.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all invoicing-related tools
 */
export function registerInvoicingTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Create Invoice
  // ===========================================================================
  server.tool(
    'paypal_create_invoice',
    `Create a draft invoice.

Args:
  - invoice_number: Custom invoice number (optional, auto-generated if not provided)
  - reference: Merchant reference (optional)
  - currency_code: Invoice currency (required)
  - recipient_email: Recipient's email address (required)
  - recipient_name: Recipient's name (optional)
  - items: JSON array of invoice items with format:
    [{"name": "Item name", "quantity": "1", "unit_amount": {"currency_code": "USD", "value": "100.00"}, "description": "optional description"}]
  - note: Note to recipient (optional)
  - terms_and_conditions: Terms and conditions (optional)
  - memo: Private merchant memo (optional)

Returns:
  The created draft invoice with ID.`,
    {
      invoice_number: z.string().optional().describe('Custom invoice number'),
      reference: z.string().optional().describe('Merchant reference'),
      currency_code: z.string().describe('Currency code'),
      recipient_email: z.string().email().describe('Recipient email'),
      recipient_name: z.string().optional().describe('Recipient name'),
      items: z.string().describe('JSON array of invoice items'),
      note: z.string().optional().describe('Note to recipient'),
      terms_and_conditions: z.string().optional().describe('Terms and conditions'),
      memo: z.string().optional().describe('Private merchant memo'),
    },
    async ({
      invoice_number,
      reference,
      currency_code,
      recipient_email,
      recipient_name,
      items,
      note,
      terms_and_conditions,
      memo,
    }) => {
      try {
        const invoice = await client.createInvoice({
          detail: {
            invoice_number,
            reference,
            currency_code,
            note,
            terms_and_conditions,
            memo,
          },
          primary_recipients: [
            {
              billing_info: {
                email_address: recipient_email,
                name: recipient_name ? { full_name: recipient_name } : undefined,
              },
            },
          ],
          items: JSON.parse(items),
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Invoice created', invoice }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Invoices
  // ===========================================================================
  server.tool(
    'paypal_list_invoices',
    `List invoices with optional filtering.

Args:
  - page: Page number (optional)
  - page_size: Items per page (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of invoices.`,
    {
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ page, page_size, format }) => {
      try {
        const result = await client.listInvoices({ page, page_size });
        return formatResponse(result, format, 'invoices');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Invoice
  // ===========================================================================
  server.tool(
    'paypal_get_invoice',
    `Get details of an invoice.

Args:
  - invoice_id: The invoice ID
  - format: Response format ('json' or 'markdown')

Returns:
  Invoice details including items, amounts, and status.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ invoice_id, format }) => {
      try {
        const invoice = await client.getInvoice(invoice_id);
        return formatResponse(invoice, format, 'invoice');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Invoice
  // ===========================================================================
  server.tool(
    'paypal_update_invoice',
    `Fully update a draft invoice.

Args:
  - invoice_id: The invoice ID to update
  - invoice_data: Complete invoice JSON data to replace existing

Returns:
  The updated invoice.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      invoice_data: z.string().describe('Complete invoice JSON data'),
    },
    async ({ invoice_id, invoice_data }) => {
      try {
        const invoice = await client.updateInvoice(invoice_id, JSON.parse(invoice_data));
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Invoice updated', invoice }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Invoice
  // ===========================================================================
  server.tool(
    'paypal_delete_invoice',
    `Delete a draft invoice.

Args:
  - invoice_id: The invoice ID to delete

Returns:
  Confirmation of deletion.`,
    {
      invoice_id: z.string().describe('Invoice ID to delete'),
    },
    async ({ invoice_id }) => {
      try {
        await client.deleteInvoice(invoice_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Invoice deleted' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Invoice
  // ===========================================================================
  server.tool(
    'paypal_send_invoice',
    `Send an invoice to the recipient.

Args:
  - invoice_id: The invoice ID to send
  - subject: Email subject (optional)
  - note: Additional note (optional)
  - send_to_invoicer: Also send to invoicer (optional)
  - send_to_recipient: Send to recipient (default: true)
  - additional_recipients: JSON array of additional email addresses (optional)

Returns:
  Confirmation of sending.`,
    {
      invoice_id: z.string().describe('Invoice ID to send'),
      subject: z.string().optional().describe('Email subject'),
      note: z.string().optional().describe('Additional note'),
      send_to_invoicer: z.boolean().optional().describe('Send copy to invoicer'),
      send_to_recipient: z.boolean().default(true).describe('Send to recipient'),
      additional_recipients: z.string().optional().describe('JSON array of additional emails'),
    },
    async ({
      invoice_id,
      subject,
      note,
      send_to_invoicer,
      send_to_recipient,
      additional_recipients,
    }) => {
      try {
        await client.sendInvoice(invoice_id, {
          subject,
          note,
          send_to_invoicer,
          send_to_recipient,
          additional_recipients: additional_recipients ? JSON.parse(additional_recipients) : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Invoice sent' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Send Invoice Reminder
  // ===========================================================================
  server.tool(
    'paypal_send_invoice_reminder',
    `Send a reminder for an unpaid invoice.

Args:
  - invoice_id: The invoice ID
  - subject: Email subject (optional)
  - note: Reminder note (optional)
  - additional_recipients: JSON array of additional emails (optional)

Returns:
  Confirmation of reminder sent.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      subject: z.string().optional().describe('Email subject'),
      note: z.string().optional().describe('Reminder note'),
      additional_recipients: z.string().optional().describe('JSON array of additional emails'),
    },
    async ({ invoice_id, subject, note, additional_recipients }) => {
      try {
        await client.sendInvoiceReminder(invoice_id, {
          subject,
          note,
          additional_recipients: additional_recipients ? JSON.parse(additional_recipients) : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Reminder sent' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Cancel Invoice
  // ===========================================================================
  server.tool(
    'paypal_cancel_invoice',
    `Cancel a sent invoice.

Args:
  - invoice_id: The invoice ID to cancel
  - subject: Cancellation email subject (optional)
  - note: Cancellation note (optional)
  - send_to_invoicer: Send cancellation to invoicer (optional)
  - send_to_recipient: Send cancellation to recipient (default: true)

Returns:
  Confirmation of cancellation.`,
    {
      invoice_id: z.string().describe('Invoice ID to cancel'),
      subject: z.string().optional().describe('Email subject'),
      note: z.string().optional().describe('Cancellation note'),
      send_to_invoicer: z.boolean().optional().describe('Send to invoicer'),
      send_to_recipient: z.boolean().default(true).describe('Send to recipient'),
    },
    async ({ invoice_id, subject, note, send_to_invoicer, send_to_recipient }) => {
      try {
        await client.cancelInvoice(invoice_id, {
          subject,
          note,
          send_to_invoicer,
          send_to_recipient,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Invoice cancelled' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Record Invoice Payment
  // ===========================================================================
  server.tool(
    'paypal_record_invoice_payment',
    `Record an external payment for an invoice.

Args:
  - invoice_id: The invoice ID
  - method: Payment method (BANK_TRANSFER, CASH, CHECK, CREDIT_CARD, DEBIT_CARD, PAYPAL, WIRE_TRANSFER, OTHER)
  - currency_code: Payment currency
  - value: Payment amount
  - payment_date: Date of payment (optional)
  - note: Payment note (optional)

Returns:
  The payment ID.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      method: z
        .enum([
          'BANK_TRANSFER',
          'CASH',
          'CHECK',
          'CREDIT_CARD',
          'DEBIT_CARD',
          'PAYPAL',
          'WIRE_TRANSFER',
          'OTHER',
        ])
        .describe('Payment method'),
      currency_code: z.string().describe('Currency code'),
      value: z.string().describe('Payment amount'),
      payment_date: z.string().optional().describe('Payment date'),
      note: z.string().optional().describe('Payment note'),
    },
    async ({ invoice_id, method, currency_code, value, payment_date, note }) => {
      try {
        const result = await client.recordInvoicePayment(invoice_id, {
          method,
          payment_date,
          note,
          amount: { currency_code, value },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Payment recorded', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Invoice Payment
  // ===========================================================================
  server.tool(
    'paypal_delete_invoice_payment',
    `Delete an external payment record from an invoice.

Args:
  - invoice_id: The invoice ID
  - transaction_id: The transaction/payment ID to delete

Returns:
  Confirmation of deletion.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      transaction_id: z.string().describe('Transaction ID to delete'),
    },
    async ({ invoice_id, transaction_id }) => {
      try {
        await client.deleteInvoicePayment(invoice_id, transaction_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Payment record deleted' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Record Invoice Refund
  // ===========================================================================
  server.tool(
    'paypal_record_invoice_refund',
    `Record an external refund for an invoice.

Args:
  - invoice_id: The invoice ID
  - method: Refund method
  - currency_code: Refund currency
  - value: Refund amount
  - refund_date: Date of refund (optional)

Returns:
  The refund ID.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      method: z
        .enum([
          'BANK_TRANSFER',
          'CASH',
          'CHECK',
          'CREDIT_CARD',
          'DEBIT_CARD',
          'PAYPAL',
          'WIRE_TRANSFER',
          'OTHER',
        ])
        .describe('Refund method'),
      currency_code: z.string().describe('Currency code'),
      value: z.string().describe('Refund amount'),
      refund_date: z.string().optional().describe('Refund date'),
    },
    async ({ invoice_id, method, currency_code, value, refund_date }) => {
      try {
        const result = await client.recordInvoiceRefund(invoice_id, {
          method,
          refund_date,
          amount: { currency_code, value },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Refund recorded', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Delete Invoice Refund
  // ===========================================================================
  server.tool(
    'paypal_delete_invoice_refund',
    `Delete a refund record from an invoice.

Args:
  - invoice_id: The invoice ID
  - transaction_id: The refund transaction ID to delete

Returns:
  Confirmation of deletion.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      transaction_id: z.string().describe('Refund transaction ID'),
    },
    async ({ invoice_id, transaction_id }) => {
      try {
        await client.deleteInvoiceRefund(invoice_id, transaction_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Refund record deleted' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Search Invoices
  // ===========================================================================
  server.tool(
    'paypal_search_invoices',
    `Search invoices with filters.

Args:
  - recipient_email: Filter by recipient email (optional)
  - recipient_name: Filter by recipient name (optional)
  - invoice_number: Filter by invoice number (optional)
  - status: Filter by status (optional)
  - reference: Filter by reference (optional)
  - currency_code: Filter by currency (optional)
  - memo: Filter by memo (optional)
  - page: Page number (optional)
  - page_size: Items per page (optional)
  - format: Response format

Returns:
  List of matching invoices.`,
    {
      recipient_email: z.string().optional().describe('Recipient email'),
      recipient_name: z.string().optional().describe('Recipient name'),
      invoice_number: z.string().optional().describe('Invoice number'),
      status: z.array(z.string()).optional().describe('Status filter'),
      reference: z.string().optional().describe('Reference'),
      currency_code: z.string().optional().describe('Currency code'),
      memo: z.string().optional().describe('Memo'),
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({
      recipient_email,
      recipient_name,
      invoice_number,
      status,
      reference,
      currency_code,
      memo,
      page,
      page_size,
      format,
    }) => {
      try {
        const result = await client.searchInvoices({
          recipient_email,
          recipient_full_name: recipient_name,
          invoice_number,
          status,
          reference,
          currency_code,
          memo,
          page,
          page_size,
        });
        return formatResponse(result, format, 'invoices');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Generate Invoice Number
  // ===========================================================================
  server.tool(
    'paypal_generate_invoice_number',
    `Generate the next invoice number.

Returns:
  The next invoice number to use.`,
    {},
    async () => {
      try {
        const result = await client.generateInvoiceNumber();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, invoice_number: result.invoice_number }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Generate Invoice QR Code
  // ===========================================================================
  server.tool(
    'paypal_generate_invoice_qr_code',
    `Generate a QR code for an invoice payment.

Args:
  - invoice_id: The invoice ID
  - width: QR code width in pixels (default: 500)
  - height: QR code height in pixels (default: 500)
  - action: QR code action - 'pay' or 'details' (default: pay)

Returns:
  Base64 encoded QR code image.`,
    {
      invoice_id: z.string().describe('Invoice ID'),
      width: z.number().int().default(500).describe('QR code width'),
      height: z.number().int().default(500).describe('QR code height'),
      action: z.enum(['pay', 'details']).default('pay').describe('QR code action'),
    },
    async ({ invoice_id, width, height, action }) => {
      try {
        const qrCode = await client.generateInvoiceQRCode(invoice_id, width, height);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(
                { success: true, message: 'QR code generated', base64_image: qrCode },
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
}
