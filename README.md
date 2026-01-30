# PayPal MCP Server

[![Primrose MCP](https://img.shields.io/badge/Primrose-MCP-blue)](https://primrose.dev/mcp/paypal)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A Model Context Protocol (MCP) server for the PayPal API. This server enables AI assistants to interact with PayPal for payment processing, invoicing, subscriptions, and more.

## Features

- **Orders** - Create and manage checkout orders
- **Payments** - Capture, authorize, and refund payments
- **Payouts** - Send batch payouts
- **Subscriptions** - Manage recurring billing
- **Invoicing** - Create and send invoices
- **Disputes** - Handle payment disputes
- **Transactions** - Query transaction history
- **Products** - Manage product catalog
- **Webhooks** - Configure webhook endpoints
- **Tracking** - Add shipment tracking

## Quick Start

The easiest way to get started is using the [Primrose SDK](https://github.com/primrose-ai/primrose-mcp):

```bash
npm install primrose-mcp
```

```typescript
import { createMCPClient } from 'primrose-mcp';

const client = createMCPClient('paypal', {
  headers: {
    'X-PayPal-Client-ID': 'your-client-id',
    'X-PayPal-Client-Secret': 'your-client-secret'
  }
});
```

## Manual Installation

Clone and install dependencies:

```bash
git clone https://github.com/primrose-ai/primrose-mcp-paypal.git
cd primrose-mcp-paypal
npm install
```

## Configuration

### Required Headers

| Header | Description |
|--------|-------------|
| `X-PayPal-Client-ID` | PayPal API Client ID |
| `X-PayPal-Client-Secret` | PayPal API Client Secret |

### Optional Headers

| Header | Description |
|--------|-------------|
| `X-PayPal-Sandbox` | Set to "true" for sandbox environment (default: false) |

### Getting Your Credentials

1. Log into [PayPal Developer Dashboard](https://developer.paypal.com/dashboard/)
2. Navigate to Apps & Credentials
3. Create a new app or use existing
4. Copy Client ID and Secret

## Available Tools

### Order Tools
- `paypal_create_order` - Create a checkout order
- `paypal_get_order` - Get order details
- `paypal_capture_order` - Capture payment for an order
- `paypal_authorize_order` - Authorize an order

### Payment Tools
- `paypal_get_capture` - Get captured payment details
- `paypal_refund_capture` - Refund a captured payment
- `paypal_get_authorization` - Get authorization details
- `paypal_capture_authorization` - Capture an authorization
- `paypal_void_authorization` - Void an authorization

### Payout Tools
- `paypal_create_payout` - Create a batch payout
- `paypal_get_payout` - Get payout batch details
- `paypal_get_payout_item` - Get individual payout item

### Subscription Tools
- `paypal_list_plans` - List billing plans
- `paypal_create_plan` - Create a billing plan
- `paypal_get_plan` - Get plan details
- `paypal_create_subscription` - Create a subscription
- `paypal_get_subscription` - Get subscription details
- `paypal_cancel_subscription` - Cancel a subscription

### Invoice Tools
- `paypal_list_invoices` - List invoices
- `paypal_create_invoice` - Create a draft invoice
- `paypal_get_invoice` - Get invoice details
- `paypal_send_invoice` - Send an invoice
- `paypal_cancel_invoice` - Cancel a sent invoice

### Dispute Tools
- `paypal_list_disputes` - List disputes
- `paypal_get_dispute` - Get dispute details
- `paypal_accept_dispute_claim` - Accept a claim

### Transaction Tools
- `paypal_list_transactions` - List transaction history
- `paypal_list_balances` - Get account balances

### Product Tools
- `paypal_list_products` - List catalog products
- `paypal_create_product` - Create a product
- `paypal_get_product` - Get product details

### Webhook Tools
- `paypal_list_webhooks` - List configured webhooks
- `paypal_create_webhook` - Create a webhook
- `paypal_delete_webhook` - Delete a webhook

### Tracking Tools
- `paypal_add_tracking` - Add shipment tracking
- `paypal_update_tracking` - Update tracking info

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type check
npm run typecheck

# Lint
npm run lint
```

## Related Resources

- [Primrose SDK](https://github.com/primrose-ai/primrose-mcp) - Unified SDK for all Primrose MCP servers
- [PayPal REST API Documentation](https://developer.paypal.com/docs/api/overview/)
- [PayPal Developer Portal](https://developer.paypal.com/)
- [Model Context Protocol](https://modelcontextprotocol.io/)
