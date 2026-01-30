/**
 * Subscriptions Tools
 *
 * MCP tools for PayPal Subscriptions/Billing API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all subscription-related tools (plans and subscriptions)
 */
export function registerSubscriptionTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // BILLING PLANS
  // ===========================================================================

  // ---------------------------------------------------------------------------
  // Create Plan
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_create_plan',
    `Create a billing plan for recurring payments.

Args:
  - product_id: ID of the product this plan belongs to (required)
  - name: Plan name (required)
  - description: Plan description (optional)
  - status: Plan status - 'ACTIVE' or 'INACTIVE' (default: ACTIVE)
  - billing_cycles: JSON array of billing cycles with format:
    [{"frequency": {"interval_unit": "MONTH", "interval_count": 1}, "tenure_type": "REGULAR", "sequence": 1, "total_cycles": 0, "pricing_scheme": {"fixed_price": {"value": "10.00", "currency_code": "USD"}}}]
  - payment_preferences: JSON object with setup_fee, auto_bill_outstanding, etc. (optional)

Returns:
  The created plan with ID.`,
    {
      product_id: z.string().describe('Product ID'),
      name: z.string().describe('Plan name'),
      description: z.string().optional().describe('Plan description'),
      status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE').describe('Plan status'),
      billing_cycles: z.string().describe('JSON array of billing cycles'),
      payment_preferences: z.string().optional().describe('JSON payment preferences'),
    },
    async ({ product_id, name, description, status, billing_cycles, payment_preferences }) => {
      try {
        const plan = await client.createPlan({
          product_id,
          name,
          description,
          status,
          billing_cycles: JSON.parse(billing_cycles),
          payment_preferences: payment_preferences ? JSON.parse(payment_preferences) : undefined,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Plan created', plan }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // List Plans
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_list_plans',
    `List billing plans with optional filtering.

Args:
  - product_id: Filter by product ID (optional)
  - page: Page number (optional)
  - page_size: Items per page (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of plans.`,
    {
      product_id: z.string().optional().describe('Filter by product ID'),
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ product_id, page, page_size, format }) => {
      try {
        const result = await client.listPlans({ product_id, page, page_size });
        return formatResponse(result, format, 'plans');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Get Plan
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_get_plan',
    `Get details of a billing plan.

Args:
  - plan_id: The plan ID
  - format: Response format ('json' or 'markdown')

Returns:
  Plan details including billing cycles and payment preferences.`,
    {
      plan_id: z.string().describe('Plan ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ plan_id, format }) => {
      try {
        const plan = await client.getPlan(plan_id);
        return formatResponse(plan, format, 'plan');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Update Plan
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_update_plan',
    `Update a billing plan with patch operations.

Args:
  - plan_id: The plan ID to update
  - op: Patch operation type
  - path: JSON Pointer path to update (e.g., '/description')
  - value: New value as JSON string

Returns:
  Confirmation of update.`,
    {
      plan_id: z.string().describe('Plan ID'),
      op: z.enum(['add', 'remove', 'replace']).describe('Patch operation'),
      path: z.string().describe('JSON Pointer path'),
      value: z.string().optional().describe('New value as JSON string'),
    },
    async ({ plan_id, op, path, value }) => {
      try {
        const parsedValue = value ? JSON.parse(value) : undefined;
        await client.updatePlan(plan_id, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Plan updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Activate Plan
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_activate_plan',
    `Activate a billing plan.

Args:
  - plan_id: The plan ID to activate

Returns:
  Confirmation of activation.`,
    {
      plan_id: z.string().describe('Plan ID to activate'),
    },
    async ({ plan_id }) => {
      try {
        await client.activatePlan(plan_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Plan activated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Deactivate Plan
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_deactivate_plan',
    `Deactivate a billing plan.

Args:
  - plan_id: The plan ID to deactivate

Returns:
  Confirmation of deactivation.`,
    {
      plan_id: z.string().describe('Plan ID to deactivate'),
    },
    async ({ plan_id }) => {
      try {
        await client.deactivatePlan(plan_id);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Plan deactivated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Update Plan Pricing
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_update_plan_pricing',
    `Update pricing for a billing plan.

Args:
  - plan_id: The plan ID
  - pricing_schemes: JSON array of pricing scheme updates

Returns:
  Confirmation of pricing update.`,
    {
      plan_id: z.string().describe('Plan ID'),
      pricing_schemes: z.string().describe('JSON array of pricing scheme updates'),
    },
    async ({ plan_id, pricing_schemes }) => {
      try {
        await client.updatePlanPricing(plan_id, JSON.parse(pricing_schemes));
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Plan pricing updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // SUBSCRIPTIONS
  // ===========================================================================

  // ---------------------------------------------------------------------------
  // Create Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_create_subscription',
    `Create a subscription for a billing plan.

Args:
  - plan_id: The plan ID to subscribe to (required)
  - subscriber_email: Subscriber's email address (optional)
  - subscriber_given_name: Subscriber's first name (optional)
  - subscriber_surname: Subscriber's last name (optional)
  - start_time: Subscription start time in ISO 8601 format (optional)
  - custom_id: Custom merchant ID for tracking (optional)
  - return_url: URL to redirect after approval (optional)
  - cancel_url: URL to redirect if cancelled (optional)

Returns:
  The created subscription with approval links.`,
    {
      plan_id: z.string().describe('Plan ID'),
      subscriber_email: z.string().email().optional().describe('Subscriber email'),
      subscriber_given_name: z.string().optional().describe('Subscriber first name'),
      subscriber_surname: z.string().optional().describe('Subscriber last name'),
      start_time: z.string().optional().describe('Start time (ISO 8601)'),
      custom_id: z.string().optional().describe('Custom merchant ID'),
      return_url: z.string().optional().describe('Return URL'),
      cancel_url: z.string().optional().describe('Cancel URL'),
    },
    async ({
      plan_id,
      subscriber_email,
      subscriber_given_name,
      subscriber_surname,
      start_time,
      custom_id,
      return_url,
      cancel_url,
    }) => {
      try {
        const subscription = await client.createSubscription({
          plan_id,
          start_time,
          custom_id,
          subscriber:
            subscriber_email || subscriber_given_name || subscriber_surname
              ? {
                  email_address: subscriber_email,
                  name:
                    subscriber_given_name || subscriber_surname
                      ? { given_name: subscriber_given_name, surname: subscriber_surname }
                      : undefined,
                }
              : undefined,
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
              text: JSON.stringify(
                { success: true, message: 'Subscription created', subscription },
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

  // ---------------------------------------------------------------------------
  // Get Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_get_subscription',
    `Get details of a subscription.

Args:
  - subscription_id: The subscription ID
  - format: Response format ('json' or 'markdown')

Returns:
  Subscription details including status, billing info, and subscriber.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ subscription_id, format }) => {
      try {
        const subscription = await client.getSubscription(subscription_id);
        return formatResponse(subscription, format, 'subscription');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Update Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_update_subscription',
    `Update a subscription with patch operations.

Args:
  - subscription_id: The subscription ID to update
  - op: Patch operation type
  - path: JSON Pointer path to update
  - value: New value as JSON string

Returns:
  Confirmation of update.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      op: z.enum(['add', 'remove', 'replace']).describe('Patch operation'),
      path: z.string().describe('JSON Pointer path'),
      value: z.string().optional().describe('New value as JSON string'),
    },
    async ({ subscription_id, op, path, value }) => {
      try {
        const parsedValue = value ? JSON.parse(value) : undefined;
        await client.updateSubscription(subscription_id, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Subscription updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Revise Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_revise_subscription',
    `Revise a subscription (change plan, quantity, etc.).

Args:
  - subscription_id: The subscription ID to revise
  - plan_id: New plan ID (optional)
  - quantity: New quantity (optional)
  - effective_time: When revision takes effect (optional)

Returns:
  The revised subscription details.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      plan_id: z.string().optional().describe('New plan ID'),
      quantity: z.string().optional().describe('New quantity'),
      effective_time: z.string().optional().describe('Effective time (ISO 8601)'),
    },
    async ({ subscription_id, plan_id, quantity, effective_time }) => {
      try {
        const result = await client.reviseSubscription(subscription_id, {
          plan_id,
          quantity,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Subscription revised', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Suspend Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_suspend_subscription',
    `Suspend an active subscription.

Args:
  - subscription_id: The subscription ID to suspend
  - reason: Reason for suspension (required)

Returns:
  Confirmation of suspension.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      reason: z.string().describe('Reason for suspension'),
    },
    async ({ subscription_id, reason }) => {
      try {
        await client.suspendSubscription(subscription_id, reason);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Subscription suspended' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Activate Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_activate_subscription',
    `Activate a suspended subscription.

Args:
  - subscription_id: The subscription ID to activate
  - reason: Reason for activation (required)

Returns:
  Confirmation of activation.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      reason: z.string().describe('Reason for activation'),
    },
    async ({ subscription_id, reason }) => {
      try {
        await client.activateSubscription(subscription_id, reason);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Subscription activated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Cancel Subscription
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_cancel_subscription',
    `Cancel a subscription.

Args:
  - subscription_id: The subscription ID to cancel
  - reason: Reason for cancellation (required)

Returns:
  Confirmation of cancellation.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      reason: z.string().describe('Reason for cancellation'),
    },
    async ({ subscription_id, reason }) => {
      try {
        await client.cancelSubscription(subscription_id, reason);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Subscription cancelled' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // Capture Subscription Payment
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_capture_subscription_payment',
    `Capture an outstanding payment for a subscription.

Args:
  - subscription_id: The subscription ID
  - note: Note about the capture (required)
  - capture_type: Type of capture - 'OUTSTANDING_BALANCE' (required)
  - currency_code: Currency code (required)
  - value: Amount to capture (required)

Returns:
  The capture transaction details.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      note: z.string().describe('Capture note'),
      capture_type: z.enum(['OUTSTANDING_BALANCE']).describe('Capture type'),
      currency_code: z.string().describe('Currency code'),
      value: z.string().describe('Amount to capture'),
    },
    async ({ subscription_id, note, capture_type, currency_code, value }) => {
      try {
        const result = await client.captureSubscriptionPayment(subscription_id, {
          note,
          capture_type,
          amount: { currency_code, value },
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Payment captured', result }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ---------------------------------------------------------------------------
  // List Subscription Transactions
  // ---------------------------------------------------------------------------
  server.tool(
    'paypal_list_subscription_transactions',
    `List transactions for a subscription.

Args:
  - subscription_id: The subscription ID
  - start_time: Start of date range (ISO 8601) (required)
  - end_time: End of date range (ISO 8601) (required)
  - format: Response format ('json' or 'markdown')

Returns:
  List of subscription transactions.`,
    {
      subscription_id: z.string().describe('Subscription ID'),
      start_time: z.string().describe('Start time (ISO 8601)'),
      end_time: z.string().describe('End time (ISO 8601)'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ subscription_id, start_time, end_time, format }) => {
      try {
        const result = await client.listSubscriptionTransactions(subscription_id, start_time, end_time);
        return formatResponse(result, format, 'transactions');
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
