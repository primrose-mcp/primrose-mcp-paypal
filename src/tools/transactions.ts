/**
 * Transactions Tools
 *
 * MCP tools for PayPal Transaction Search/Reporting API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all transaction-related tools
 */
export function registerTransactionTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // List Transactions
  // ===========================================================================
  server.tool(
    'paypal_list_transactions',
    `Search transactions within a date range.

Args:
  - start_date: Start of date range (ISO 8601) (required)
  - end_date: End of date range (ISO 8601) (required)
  - transaction_id: Filter by transaction ID (optional)
  - transaction_type: Filter by transaction type (optional)
  - transaction_status: Filter by status (optional)
  - transaction_amount: Filter by amount (optional)
  - transaction_currency: Filter by currency (optional)
  - payment_instrument_type: Filter by payment type (optional)
  - store_id: Filter by store ID (optional)
  - terminal_id: Filter by terminal ID (optional)
  - page: Page number (optional)
  - page_size: Items per page (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  List of transactions matching criteria.`,
    {
      start_date: z.string().describe('Start date (ISO 8601)'),
      end_date: z.string().describe('End date (ISO 8601)'),
      transaction_id: z.string().optional().describe('Transaction ID filter'),
      transaction_type: z.string().optional().describe('Transaction type filter'),
      transaction_status: z
        .enum(['D', 'P', 'S', 'V'])
        .optional()
        .describe('Status: D=Denied, P=Pending, S=Success, V=Reversed'),
      transaction_amount: z.string().optional().describe('Amount filter'),
      transaction_currency: z.string().optional().describe('Currency filter'),
      payment_instrument_type: z
        .enum(['CREDITCARD', 'DEBITCARD', 'PAY_UPON_INVOICE', 'MYPAYPAL'])
        .optional()
        .describe('Payment type filter'),
      store_id: z.string().optional().describe('Store ID filter'),
      terminal_id: z.string().optional().describe('Terminal ID filter'),
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({
      start_date,
      end_date,
      transaction_id,
      transaction_type,
      transaction_status,
      transaction_amount,
      transaction_currency,
      payment_instrument_type,
      store_id,
      terminal_id,
      page,
      page_size,
      format,
    }) => {
      try {
        const result = await client.listTransactions({
          start_date,
          end_date,
          transaction_id,
          transaction_type,
          transaction_status,
          transaction_amount,
          transaction_currency,
          payment_instrument_type,
          store_id,
          terminal_id,
          page,
          page_size,
        });
        return formatResponse(result, format, 'transactions');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Balances
  // ===========================================================================
  server.tool(
    'paypal_get_balances',
    `Get account balances.

Args:
  - as_of_time: Get balances as of this time (ISO 8601) (optional)
  - currency_code: Filter by currency (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Account balances by currency.`,
    {
      as_of_time: z.string().optional().describe('As-of time (ISO 8601)'),
      currency_code: z.string().optional().describe('Currency filter'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ as_of_time, currency_code, format }) => {
      try {
        const result = await client.getBalances({ as_of_time, currency_code });
        return formatResponse(result, format, 'balances');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
