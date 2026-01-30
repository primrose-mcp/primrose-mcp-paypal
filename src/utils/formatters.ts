/**
 * Response Formatting Utilities
 *
 * Helpers for formatting PayPal tool responses in JSON or Markdown.
 */

import type {
  Order,
  PayoutBatch,
  Plan,
  Subscription,
  Invoice,
  Dispute,
  Transaction,
  Webhook,
  Product,
  ResponseFormat,
} from '../types/entities.js';
import { PayPalApiError, formatErrorForLogging } from './errors.js';

/**
 * MCP tool response type
 * Note: Index signature required for MCP SDK 1.25+ compatibility
 */
export interface ToolResponse {
  [key: string]: unknown;
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Format a successful response
 */
export function formatResponse(
  data: unknown,
  format: ResponseFormat,
  entityType: string
): ToolResponse {
  if (format === 'markdown') {
    return {
      content: [{ type: 'text', text: formatAsMarkdown(data, entityType) }],
    };
  }
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/**
 * Format an error response
 */
export function formatError(error: unknown): ToolResponse {
  const errorInfo = formatErrorForLogging(error);

  let message: string;
  if (error instanceof PayPalApiError) {
    message = `Error: ${error.message}`;
    if (error.retryable) {
      message += ' (retryable)';
    }
    if (error.debugId) {
      message += ` [Debug ID: ${error.debugId}]`;
    }
  } else if (error instanceof Error) {
    message = `Error: ${error.message}`;
  } else {
    message = `Error: ${String(error)}`;
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({ error: message, details: errorInfo }, null, 2),
      },
    ],
    isError: true,
  };
}

/**
 * Paginated response shape from PayPal APIs
 */
interface PayPalPaginatedResponse {
  items?: unknown[];
  plans?: unknown[];
  products?: unknown[];
  webhooks?: unknown[];
  events?: unknown[];
  transaction_details?: unknown[];
  total_items?: number;
  total_pages?: number;
}

/**
 * Format data as Markdown
 */
function formatAsMarkdown(data: unknown, entityType: string): string {
  if (isPaginatedResponse(data)) {
    return formatPaginatedAsMarkdown(data, entityType);
  }

  if (Array.isArray(data)) {
    return formatArrayAsMarkdown(data, entityType);
  }

  if (typeof data === 'object' && data !== null) {
    return formatObjectAsMarkdown(data as Record<string, unknown>, entityType);
  }

  return String(data);
}

/**
 * Type guard for paginated response
 */
function isPaginatedResponse(data: unknown): data is PayPalPaginatedResponse {
  if (typeof data !== 'object' || data === null) return false;
  const obj = data as PayPalPaginatedResponse;
  return (
    Array.isArray(obj.items) ||
    Array.isArray(obj.plans) ||
    Array.isArray(obj.products) ||
    Array.isArray(obj.webhooks) ||
    Array.isArray(obj.events) ||
    Array.isArray(obj.transaction_details)
  );
}

/**
 * Extract items from paginated response
 */
function extractItems(data: PayPalPaginatedResponse): unknown[] {
  return (
    data.items ||
    data.plans ||
    data.products ||
    data.webhooks ||
    data.events ||
    data.transaction_details ||
    []
  );
}

/**
 * Format paginated response as Markdown
 */
function formatPaginatedAsMarkdown(data: PayPalPaginatedResponse, entityType: string): string {
  const lines: string[] = [];
  const items = extractItems(data);

  lines.push(`## ${capitalize(entityType)}`);
  lines.push('');

  if (data.total_items !== undefined) {
    lines.push(`**Total:** ${data.total_items} | **Showing:** ${items.length}`);
  } else {
    lines.push(`**Showing:** ${items.length}`);
  }

  if (data.total_pages !== undefined && data.total_pages > 1) {
    lines.push(`**Total Pages:** ${data.total_pages}`);
  }
  lines.push('');

  if (items.length === 0) {
    lines.push('_No items found._');
    return lines.join('\n');
  }

  // Format items based on entity type
  switch (entityType) {
    case 'orders':
      lines.push(formatOrdersTable(items as Order[]));
      break;
    case 'payouts':
      lines.push(formatPayoutsTable(items as PayoutBatch[]));
      break;
    case 'plans':
      lines.push(formatPlansTable(items as Plan[]));
      break;
    case 'subscriptions':
      lines.push(formatSubscriptionsTable(items as Subscription[]));
      break;
    case 'invoices':
      lines.push(formatInvoicesTable(items as Invoice[]));
      break;
    case 'disputes':
      lines.push(formatDisputesTable(items as Dispute[]));
      break;
    case 'transactions':
      lines.push(formatTransactionsTable(items as Transaction[]));
      break;
    case 'webhooks':
      lines.push(formatWebhooksTable(items as Webhook[]));
      break;
    case 'products':
      lines.push(formatProductsTable(items as Product[]));
      break;
    default:
      lines.push(formatGenericTable(items));
  }

  return lines.join('\n');
}

/**
 * Format orders as Markdown table
 */
function formatOrdersTable(orders: Order[]): string {
  const lines: string[] = [];
  lines.push('| ID | Status | Intent | Amount | Created |');
  lines.push('|---|---|---|---|---|');

  for (const order of orders) {
    const amount = order.purchase_units?.[0]?.amount;
    const amountStr = amount ? `${amount.currency_code} ${amount.value}` : '-';
    lines.push(
      `| ${order.id} | ${order.status} | ${order.intent || '-'} | ${amountStr} | ${order.create_time || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format payouts as Markdown table
 */
function formatPayoutsTable(payouts: PayoutBatch[]): string {
  const lines: string[] = [];
  lines.push('| Batch ID | Status | Amount | Fees | Items |');
  lines.push('|---|---|---|---|---|');

  for (const payout of payouts) {
    const header = payout.batch_header;
    const amount = header?.amount ? `${header.amount.currency} ${header.amount.value}` : '-';
    const fees = header?.fees ? `${header.fees.currency} ${header.fees.value}` : '-';
    lines.push(
      `| ${header?.payout_batch_id || '-'} | ${header?.batch_status || '-'} | ${amount} | ${fees} | ${header?.batch_status || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format plans as Markdown table
 */
function formatPlansTable(plans: Plan[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Status | Product ID |');
  lines.push('|---|---|---|---|');

  for (const plan of plans) {
    lines.push(`| ${plan.id} | ${plan.name || '-'} | ${plan.status || '-'} | ${plan.product_id || '-'} |`);
  }

  return lines.join('\n');
}

/**
 * Format subscriptions as Markdown table
 */
function formatSubscriptionsTable(subscriptions: Subscription[]): string {
  const lines: string[] = [];
  lines.push('| ID | Status | Plan ID | Start Time |');
  lines.push('|---|---|---|---|');

  for (const sub of subscriptions) {
    lines.push(
      `| ${sub.id} | ${sub.status || '-'} | ${sub.plan_id || '-'} | ${sub.start_time || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format invoices as Markdown table
 */
function formatInvoicesTable(invoices: Invoice[]): string {
  const lines: string[] = [];
  lines.push('| ID | Number | Status | Amount | Due Date |');
  lines.push('|---|---|---|---|---|');

  for (const invoice of invoices) {
    const amount = invoice.amount?.value
      ? `${invoice.amount.currency_code} ${invoice.amount.value}`
      : '-';
    lines.push(
      `| ${invoice.id} | ${invoice.detail?.invoice_number || '-'} | ${invoice.status || '-'} | ${amount} | ${invoice.detail?.payment_term?.due_date || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format disputes as Markdown table
 */
function formatDisputesTable(disputes: Dispute[]): string {
  const lines: string[] = [];
  lines.push('| ID | Status | Reason | Amount | Created |');
  lines.push('|---|---|---|---|---|');

  for (const dispute of disputes) {
    const amount = dispute.dispute_amount
      ? `${dispute.dispute_amount.currency_code} ${dispute.dispute_amount.value}`
      : '-';
    lines.push(
      `| ${dispute.dispute_id} | ${dispute.status || '-'} | ${dispute.reason || '-'} | ${amount} | ${dispute.create_time || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format transactions as Markdown table
 */
function formatTransactionsTable(transactions: Transaction[]): string {
  const lines: string[] = [];
  lines.push('| Transaction ID | Type | Status | Amount | Date |');
  lines.push('|---|---|---|---|---|');

  for (const txn of transactions) {
    const info = txn.transaction_info;
    const amount = info?.transaction_amount
      ? `${info.transaction_amount.currency_code} ${info.transaction_amount.value}`
      : '-';
    lines.push(
      `| ${info?.transaction_id || '-'} | ${info?.transaction_event_code || '-'} | ${info?.transaction_status || '-'} | ${amount} | ${info?.transaction_initiation_date || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format webhooks as Markdown table
 */
function formatWebhooksTable(webhooks: Webhook[]): string {
  const lines: string[] = [];
  lines.push('| ID | URL | Events |');
  lines.push('|---|---|---|');

  for (const webhook of webhooks) {
    const eventTypes = webhook.event_types?.map((e) => e.name).join(', ') || '-';
    lines.push(`| ${webhook.id} | ${webhook.url || '-'} | ${eventTypes} |`);
  }

  return lines.join('\n');
}

/**
 * Format products as Markdown table
 */
function formatProductsTable(products: Product[]): string {
  const lines: string[] = [];
  lines.push('| ID | Name | Type | Category |');
  lines.push('|---|---|---|---|');

  for (const product of products) {
    lines.push(
      `| ${product.id} | ${product.name || '-'} | ${product.type || '-'} | ${product.category || '-'} |`
    );
  }

  return lines.join('\n');
}

/**
 * Format a generic array as Markdown table
 */
function formatGenericTable(items: unknown[]): string {
  if (items.length === 0) return '_No items_';

  const first = items[0] as Record<string, unknown>;
  const keys = Object.keys(first).slice(0, 5); // Limit columns

  const lines: string[] = [];
  lines.push(`| ${keys.join(' | ')} |`);
  lines.push(`|${keys.map(() => '---').join('|')}|`);

  for (const item of items) {
    const record = item as Record<string, unknown>;
    const values = keys.map((k) => String(record[k] ?? '-'));
    lines.push(`| ${values.join(' | ')} |`);
  }

  return lines.join('\n');
}

/**
 * Format an array as Markdown
 */
function formatArrayAsMarkdown(data: unknown[], entityType: string): string {
  switch (entityType) {
    case 'orders':
      return formatOrdersTable(data as Order[]);
    case 'plans':
      return formatPlansTable(data as Plan[]);
    case 'products':
      return formatProductsTable(data as Product[]);
    case 'webhooks':
      return formatWebhooksTable(data as Webhook[]);
    default:
      return formatGenericTable(data);
  }
}

/**
 * Format a single object as Markdown
 */
function formatObjectAsMarkdown(data: Record<string, unknown>, entityType: string): string {
  const lines: string[] = [];
  lines.push(`## ${capitalize(entityType.replace(/s$/, ''))}`);
  lines.push('');

  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined) continue;

    if (typeof value === 'object') {
      lines.push(`**${formatKey(key)}:**`);
      lines.push('```json');
      lines.push(JSON.stringify(value, null, 2));
      lines.push('```');
    } else {
      lines.push(`**${formatKey(key)}:** ${value}`);
    }
  }

  return lines.join('\n');
}

/**
 * Capitalize first letter
 */
function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a key for display (snake_case to Title Case)
 */
function formatKey(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}
