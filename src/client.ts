/**
 * PayPal API Client
 *
 * Implements PayPal REST API with OAuth 2.0 authentication.
 * Supports both sandbox and production environments.
 *
 * MULTI-TENANT: This client receives credentials per-request via TenantCredentials,
 * allowing a single server to serve multiple tenants with different API credentials.
 */

import type {
  AcceptDisputeInput,
  AcknowledgeReturnInput,
  AddTrackingInput,
  AppealInput,
  Authorization,
  BalanceInfo,
  Capture,
  CreateInvoiceInput,
  CreateOrderInput,
  CreatePayoutInput,
  CreatePlanInput,
  CreateProductInput,
  CreateSubscriptionInput,
  CreateWebhookInput,
  Dispute,
  DisputeEvidence,
  Invoice,
  InvoiceNotificationInput,
  InvoicePaymentInput,
  InvoiceRefundInput,
  InvoiceSearchInput,
  ListDisputesInput,
  MakeOfferInput,
  Order,
  PayoutBatch,
  PayoutItemDetail,
  Plan,
  Product,
  Refund,
  SimulateEventInput,
  Subscription,
  Tracker,
  Transaction,
  TransactionSearchParams,
  UpdateTrackingInput,
  VerifyWebhookInput,
  Webhook,
  WebhookEvent,
  WebhookEventListInput,
} from './types/entities.js';
import type { TenantCredentials } from './types/env.js';
import { AuthenticationError, PayPalApiError, RateLimitError } from './utils/errors.js';

// =============================================================================
// Configuration
// =============================================================================

const API_BASE_URL_SANDBOX = 'https://api-m.sandbox.paypal.com';
const API_BASE_URL_LIVE = 'https://api-m.paypal.com';

// =============================================================================
// PayPal Client Interface
// =============================================================================

export interface PayPalClient {
  // Connection
  testConnection(): Promise<{ connected: boolean; message: string }>;

  // Orders API
  createOrder(input: CreateOrderInput): Promise<Order>;
  getOrder(orderId: string): Promise<Order>;
  updateOrder(orderId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<Order>;
  authorizeOrder(orderId: string): Promise<Order>;
  captureOrder(orderId: string): Promise<Order>;

  // Payments API - Authorizations
  getAuthorization(authorizationId: string): Promise<Authorization>;
  captureAuthorization(authorizationId: string, input?: { amount?: { currency_code: string; value: string }; invoice_id?: string; final_capture?: boolean; note_to_payer?: string; soft_descriptor?: string }): Promise<Capture>;
  reauthorize(authorizationId: string): Promise<Authorization>;
  voidAuthorization(authorizationId: string): Promise<void>;

  // Payments API - Captures
  getCapture(captureId: string): Promise<Capture>;
  refundCapture(captureId: string, input?: { amount?: { currency_code: string; value: string }; invoice_id?: string; note_to_payer?: string }): Promise<Refund>;

  // Payments API - Refunds
  getRefund(refundId: string): Promise<Refund>;

  // Payouts API
  createPayout(input: CreatePayoutInput): Promise<PayoutBatch>;
  getPayoutBatch(payoutBatchId: string): Promise<PayoutBatch>;
  getPayoutItem(payoutItemId: string): Promise<PayoutItemDetail>;
  cancelPayoutItem(payoutItemId: string): Promise<PayoutItemDetail>;

  // Subscriptions API - Plans
  createPlan(input: CreatePlanInput): Promise<Plan>;
  listPlans(params?: { product_id?: string; plan_ids?: string; page?: number; page_size?: number; total_required?: boolean }): Promise<{ plans: Plan[]; total_items?: number; total_pages?: number }>;
  getPlan(planId: string): Promise<Plan>;
  updatePlan(planId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void>;
  activatePlan(planId: string): Promise<void>;
  deactivatePlan(planId: string): Promise<void>;
  updatePlanPricing(planId: string, pricing_schemes: Array<{ billing_cycle_sequence: number; pricing_scheme: { fixed_price: { currency_code: string; value: string } } }>): Promise<void>;

  // Subscriptions API - Subscriptions
  createSubscription(input: CreateSubscriptionInput): Promise<Subscription>;
  getSubscription(subscriptionId: string): Promise<Subscription>;
  updateSubscription(subscriptionId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void>;
  reviseSubscription(subscriptionId: string, input: { plan_id?: string; quantity?: string; shipping_amount?: { currency_code: string; value: string }; application_context?: { brand_name?: string; locale?: string; return_url: string; cancel_url: string } }): Promise<Subscription>;
  suspendSubscription(subscriptionId: string, reason?: string): Promise<void>;
  activateSubscription(subscriptionId: string, reason?: string): Promise<void>;
  cancelSubscription(subscriptionId: string, reason?: string): Promise<void>;
  captureSubscriptionPayment(subscriptionId: string, input: { note: string; capture_type: string; amount: { currency_code: string; value: string } }): Promise<{ id: string; status: string; amount: { currency_code: string; value: string } }>;
  listSubscriptionTransactions(subscriptionId: string, start_time: string, end_time: string): Promise<{ transactions: Array<Record<string, unknown>> }>;

  // Catalog Products API
  createProduct(input: CreateProductInput): Promise<Product>;
  listProducts(params?: { page?: number; page_size?: number; total_required?: boolean }): Promise<{ products: Product[]; total_items?: number; total_pages?: number }>;
  getProduct(productId: string): Promise<Product>;
  updateProduct(productId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void>;

  // Invoicing API
  createInvoice(input: CreateInvoiceInput): Promise<Invoice>;
  listInvoices(params?: { page?: number; page_size?: number; total_required?: boolean; fields?: string }): Promise<{ items: Invoice[]; total_items?: number; total_pages?: number }>;
  getInvoice(invoiceId: string): Promise<Invoice>;
  updateInvoice(invoiceId: string, input: CreateInvoiceInput, send_to_recipient?: boolean, send_to_invoicer?: boolean): Promise<Invoice>;
  deleteInvoice(invoiceId: string): Promise<void>;
  sendInvoice(invoiceId: string, input?: InvoiceNotificationInput): Promise<void>;
  sendInvoiceReminder(invoiceId: string, input?: InvoiceNotificationInput): Promise<void>;
  cancelInvoice(invoiceId: string, input?: InvoiceNotificationInput): Promise<void>;
  recordInvoicePayment(invoiceId: string, input: InvoicePaymentInput): Promise<{ payment_id: string }>;
  deleteInvoicePayment(invoiceId: string, transactionId: string): Promise<void>;
  recordInvoiceRefund(invoiceId: string, input: InvoiceRefundInput): Promise<{ refund_id: string }>;
  deleteInvoiceRefund(invoiceId: string, transactionId: string): Promise<void>;
  searchInvoices(input: InvoiceSearchInput): Promise<{ items: Invoice[]; total_items?: number; total_pages?: number }>;
  generateInvoiceNumber(): Promise<{ invoice_number: string }>;
  generateInvoiceQRCode(invoiceId: string, width?: number, height?: number): Promise<string>;

  // Disputes API
  listDisputes(params?: ListDisputesInput): Promise<{ items: Dispute[]; total_items?: number; total_pages?: number }>;
  getDispute(disputeId: string): Promise<Dispute>;
  acceptDispute(disputeId: string, input?: AcceptDisputeInput): Promise<void>;
  sendDisputeMessage(disputeId: string, message: string): Promise<void>;
  makeDisputeOffer(disputeId: string, input: MakeOfferInput): Promise<void>;
  escalateDispute(disputeId: string, note?: string): Promise<void>;
  provideDisputeEvidence(disputeId: string, input?: DisputeEvidence): Promise<void>;
  acknowledgeReturnItem(disputeId: string, input: AcknowledgeReturnInput): Promise<void>;
  appealDispute(disputeId: string, input?: AppealInput): Promise<void>;

  // Transaction Search API
  listTransactions(params: TransactionSearchParams): Promise<{ transaction_details: Transaction[]; total_items?: number; total_pages?: number }>;
  getBalances(params?: { as_of_time?: string; currency_code?: string }): Promise<BalanceInfo>;

  // Webhooks API
  createWebhook(input: CreateWebhookInput): Promise<Webhook>;
  listWebhooks(): Promise<{ webhooks: Webhook[] }>;
  getWebhook(webhookId: string): Promise<Webhook>;
  updateWebhook(webhookId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<Webhook>;
  deleteWebhook(webhookId: string): Promise<void>;
  listWebhookEventTypes(): Promise<{ event_types: Array<{ name: string; description?: string }> }>;
  listWebhookEvents(params?: WebhookEventListInput): Promise<{ events: WebhookEvent[]; count?: number }>;
  getWebhookEvent(eventId: string): Promise<WebhookEvent>;
  resendWebhookEvent(eventId: string, webhook_ids?: string[]): Promise<void>;
  verifyWebhookSignature(input: VerifyWebhookInput): Promise<{ verification_status: 'SUCCESS' | 'FAILURE' }>;
  simulateWebhookEvent(input: SimulateEventInput): Promise<WebhookEvent>;

  // Tracking API
  addTracking(input: AddTrackingInput): Promise<Tracker>;
  addTrackingBatch(trackers: AddTrackingInput[]): Promise<{ tracker_identifiers: Tracker[]; errors?: Array<{ name?: string; message?: string; details?: unknown[] }> }>;
  getTracking(transactionId: string, trackingNumber: string): Promise<Tracker>;
  updateTracking(transactionId: string, trackingNumber: string, input: UpdateTrackingInput): Promise<void>;
}

// =============================================================================
// PayPal Client Implementation
// =============================================================================

class PayPalClientImpl implements PayPalClient {
  private credentials: TenantCredentials;
  private accessToken: string | null = null;
  private tokenExpiry = 0;

  constructor(credentials: TenantCredentials) {
    this.credentials = credentials;
  }

  private getBaseUrl(): string {
    return this.credentials.sandbox ? API_BASE_URL_SANDBOX : API_BASE_URL_LIVE;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const credentials = btoa(`${this.credentials.clientId}:${this.credentials.clientSecret}`);

    const response = await fetch(`${this.getBaseUrl()}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new AuthenticationError(`Failed to get access token: ${errorText}`);
    }

    const data = (await response.json()) as { access_token: string; expires_in: number };
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await this.getAccessToken();
    const url = `${this.getBaseUrl()}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      throw new RateLimitError('Rate limit exceeded', retryAfter ? parseInt(retryAfter, 10) : 60);
    }

    if (response.status === 401) {
      this.accessToken = null;
      throw new AuthenticationError('Invalid credentials');
    }

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error: ${response.status}`;
      try {
        const errorJson = JSON.parse(errorBody);
        message = errorJson.message || errorJson.error_description || errorJson.details?.[0]?.description || message;
      } catch {
        // Use default message
      }
      throw new PayPalApiError(message, response.status);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return response.json() as Promise<T>;
  }

  // ===========================================================================
  // Connection
  // ===========================================================================

  async testConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      await this.getAccessToken();
      return { connected: true, message: 'Successfully connected to PayPal' };
    } catch (error) {
      return {
        connected: false,
        message: error instanceof Error ? error.message : 'Connection failed',
      };
    }
  }

  // ===========================================================================
  // Orders API
  // ===========================================================================

  async createOrder(input: CreateOrderInput): Promise<Order> {
    return this.request<Order>('/v2/checkout/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getOrder(orderId: string): Promise<Order> {
    return this.request<Order>(`/v2/checkout/orders/${orderId}`);
  }

  async updateOrder(orderId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<Order> {
    await this.request<void>(`/v2/checkout/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(patches),
    });
    return this.getOrder(orderId);
  }

  async authorizeOrder(orderId: string): Promise<Order> {
    return this.request<Order>(`/v2/checkout/orders/${orderId}/authorize`, { method: 'POST' });
  }

  async captureOrder(orderId: string): Promise<Order> {
    return this.request<Order>(`/v2/checkout/orders/${orderId}/capture`, { method: 'POST' });
  }

  // ===========================================================================
  // Payments API - Authorizations
  // ===========================================================================

  async getAuthorization(authorizationId: string): Promise<Authorization> {
    return this.request<Authorization>(`/v2/payments/authorizations/${authorizationId}`);
  }

  async captureAuthorization(authorizationId: string, input?: { amount?: { currency_code: string; value: string }; invoice_id?: string; final_capture?: boolean; note_to_payer?: string; soft_descriptor?: string }): Promise<Capture> {
    return this.request<Capture>(`/v2/payments/authorizations/${authorizationId}/capture`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  async reauthorize(authorizationId: string): Promise<Authorization> {
    return this.request<Authorization>(`/v2/payments/authorizations/${authorizationId}/reauthorize`, { method: 'POST' });
  }

  async voidAuthorization(authorizationId: string): Promise<void> {
    await this.request<void>(`/v2/payments/authorizations/${authorizationId}/void`, { method: 'POST' });
  }

  // ===========================================================================
  // Payments API - Captures
  // ===========================================================================

  async getCapture(captureId: string): Promise<Capture> {
    return this.request<Capture>(`/v2/payments/captures/${captureId}`);
  }

  async refundCapture(captureId: string, input?: { amount?: { currency_code: string; value: string }; invoice_id?: string; note_to_payer?: string }): Promise<Refund> {
    return this.request<Refund>(`/v2/payments/captures/${captureId}/refund`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  // ===========================================================================
  // Payments API - Refunds
  // ===========================================================================

  async getRefund(refundId: string): Promise<Refund> {
    return this.request<Refund>(`/v2/payments/refunds/${refundId}`);
  }

  // ===========================================================================
  // Payouts API
  // ===========================================================================

  async createPayout(input: CreatePayoutInput): Promise<PayoutBatch> {
    return this.request<PayoutBatch>('/v1/payments/payouts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getPayoutBatch(payoutBatchId: string): Promise<PayoutBatch> {
    return this.request<PayoutBatch>(`/v1/payments/payouts/${payoutBatchId}`);
  }

  async getPayoutItem(payoutItemId: string): Promise<PayoutItemDetail> {
    return this.request<PayoutItemDetail>(`/v1/payments/payouts-item/${payoutItemId}`);
  }

  async cancelPayoutItem(payoutItemId: string): Promise<PayoutItemDetail> {
    return this.request<PayoutItemDetail>(`/v1/payments/payouts-item/${payoutItemId}/cancel`, { method: 'POST' });
  }

  // ===========================================================================
  // Subscriptions API - Plans
  // ===========================================================================

  async createPlan(input: CreatePlanInput): Promise<Plan> {
    return this.request<Plan>('/v1/billing/plans', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async listPlans(params?: { product_id?: string; plan_ids?: string; page?: number; page_size?: number; total_required?: boolean }): Promise<{ plans: Plan[]; total_items?: number; total_pages?: number }> {
    const queryParams = new URLSearchParams();
    if (params?.product_id) queryParams.set('product_id', params.product_id);
    if (params?.plan_ids) queryParams.set('plan_ids', params.plan_ids);
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.page_size) queryParams.set('page_size', String(params.page_size));
    if (params?.total_required) queryParams.set('total_required', 'true');
    const query = queryParams.toString();
    return this.request<{ plans: Plan[]; total_items?: number; total_pages?: number }>(`/v1/billing/plans${query ? `?${query}` : ''}`);
  }

  async getPlan(planId: string): Promise<Plan> {
    return this.request<Plan>(`/v1/billing/plans/${planId}`);
  }

  async updatePlan(planId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void> {
    await this.request<void>(`/v1/billing/plans/${planId}`, { method: 'PATCH', body: JSON.stringify(patches) });
  }

  async activatePlan(planId: string): Promise<void> {
    await this.request<void>(`/v1/billing/plans/${planId}/activate`, { method: 'POST' });
  }

  async deactivatePlan(planId: string): Promise<void> {
    await this.request<void>(`/v1/billing/plans/${planId}/deactivate`, { method: 'POST' });
  }

  async updatePlanPricing(planId: string, pricing_schemes: Array<{ billing_cycle_sequence: number; pricing_scheme: { fixed_price: { currency_code: string; value: string } } }>): Promise<void> {
    await this.request<void>(`/v1/billing/plans/${planId}/update-pricing-schemes`, {
      method: 'POST',
      body: JSON.stringify({ pricing_schemes }),
    });
  }

  // ===========================================================================
  // Subscriptions API - Subscriptions
  // ===========================================================================

  async createSubscription(input: CreateSubscriptionInput): Promise<Subscription> {
    return this.request<Subscription>('/v1/billing/subscriptions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getSubscription(subscriptionId: string): Promise<Subscription> {
    return this.request<Subscription>(`/v1/billing/subscriptions/${subscriptionId}`);
  }

  async updateSubscription(subscriptionId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void> {
    await this.request<void>(`/v1/billing/subscriptions/${subscriptionId}`, { method: 'PATCH', body: JSON.stringify(patches) });
  }

  async reviseSubscription(subscriptionId: string, input: { plan_id?: string; quantity?: string; shipping_amount?: { currency_code: string; value: string }; application_context?: { brand_name?: string; locale?: string; return_url: string; cancel_url: string } }): Promise<Subscription> {
    return this.request<Subscription>(`/v1/billing/subscriptions/${subscriptionId}/revise`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async suspendSubscription(subscriptionId: string, reason?: string): Promise<void> {
    await this.request<void>(`/v1/billing/subscriptions/${subscriptionId}/suspend`, { method: 'POST', body: JSON.stringify({ reason }) });
  }

  async activateSubscription(subscriptionId: string, reason?: string): Promise<void> {
    await this.request<void>(`/v1/billing/subscriptions/${subscriptionId}/activate`, { method: 'POST', body: JSON.stringify({ reason }) });
  }

  async cancelSubscription(subscriptionId: string, reason?: string): Promise<void> {
    await this.request<void>(`/v1/billing/subscriptions/${subscriptionId}/cancel`, { method: 'POST', body: JSON.stringify({ reason }) });
  }

  async captureSubscriptionPayment(subscriptionId: string, input: { note: string; capture_type: string; amount: { currency_code: string; value: string } }): Promise<{ id: string; status: string; amount: { currency_code: string; value: string } }> {
    return this.request<{ id: string; status: string; amount: { currency_code: string; value: string } }>(`/v1/billing/subscriptions/${subscriptionId}/capture`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async listSubscriptionTransactions(subscriptionId: string, start_time: string, end_time: string): Promise<{ transactions: Array<Record<string, unknown>> }> {
    const queryParams = new URLSearchParams({ start_time, end_time });
    return this.request<{ transactions: Array<Record<string, unknown>> }>(`/v1/billing/subscriptions/${subscriptionId}/transactions?${queryParams}`);
  }

  // ===========================================================================
  // Catalog Products API
  // ===========================================================================

  async createProduct(input: CreateProductInput): Promise<Product> {
    return this.request<Product>('/v1/catalogs/products', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async listProducts(params?: { page?: number; page_size?: number; total_required?: boolean }): Promise<{ products: Product[]; total_items?: number; total_pages?: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.page_size) queryParams.set('page_size', String(params.page_size));
    if (params?.total_required) queryParams.set('total_required', 'true');
    const query = queryParams.toString();
    return this.request<{ products: Product[]; total_items?: number; total_pages?: number }>(`/v1/catalogs/products${query ? `?${query}` : ''}`);
  }

  async getProduct(productId: string): Promise<Product> {
    return this.request<Product>(`/v1/catalogs/products/${productId}`);
  }

  async updateProduct(productId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<void> {
    await this.request<void>(`/v1/catalogs/products/${productId}`, { method: 'PATCH', body: JSON.stringify(patches) });
  }

  // ===========================================================================
  // Invoicing API
  // ===========================================================================

  async createInvoice(input: CreateInvoiceInput): Promise<Invoice> {
    return this.request<Invoice>('/v2/invoicing/invoices', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async listInvoices(params?: { page?: number; page_size?: number; total_required?: boolean; fields?: string }): Promise<{ items: Invoice[]; total_items?: number; total_pages?: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.set('page', String(params.page));
    if (params?.page_size) queryParams.set('page_size', String(params.page_size));
    if (params?.total_required) queryParams.set('total_required', 'true');
    if (params?.fields) queryParams.set('fields', params.fields);
    const query = queryParams.toString();
    return this.request<{ items: Invoice[]; total_items?: number; total_pages?: number }>(`/v2/invoicing/invoices${query ? `?${query}` : ''}`);
  }

  async getInvoice(invoiceId: string): Promise<Invoice> {
    return this.request<Invoice>(`/v2/invoicing/invoices/${invoiceId}`);
  }

  async updateInvoice(invoiceId: string, input: CreateInvoiceInput, send_to_recipient?: boolean, send_to_invoicer?: boolean): Promise<Invoice> {
    const queryParams = new URLSearchParams();
    if (send_to_recipient !== undefined) queryParams.set('send_to_recipient', String(send_to_recipient));
    if (send_to_invoicer !== undefined) queryParams.set('send_to_invoicer', String(send_to_invoicer));
    const query = queryParams.toString();
    return this.request<Invoice>(`/v2/invoicing/invoices/${invoiceId}${query ? `?${query}` : ''}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteInvoice(invoiceId: string): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}`, { method: 'DELETE' });
  }

  async sendInvoice(invoiceId: string, input?: InvoiceNotificationInput): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}/send`, { method: 'POST', body: JSON.stringify(input || {}) });
  }

  async sendInvoiceReminder(invoiceId: string, input?: InvoiceNotificationInput): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}/remind`, { method: 'POST', body: JSON.stringify(input || {}) });
  }

  async cancelInvoice(invoiceId: string, input?: InvoiceNotificationInput): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}/cancel`, { method: 'POST', body: JSON.stringify(input || {}) });
  }

  async recordInvoicePayment(invoiceId: string, input: InvoicePaymentInput): Promise<{ payment_id: string }> {
    return this.request<{ payment_id: string }>(`/v2/invoicing/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteInvoicePayment(invoiceId: string, transactionId: string): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}/payments/${transactionId}`, { method: 'DELETE' });
  }

  async recordInvoiceRefund(invoiceId: string, input: InvoiceRefundInput): Promise<{ refund_id: string }> {
    return this.request<{ refund_id: string }>(`/v2/invoicing/invoices/${invoiceId}/refunds`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteInvoiceRefund(invoiceId: string, transactionId: string): Promise<void> {
    await this.request<void>(`/v2/invoicing/invoices/${invoiceId}/refunds/${transactionId}`, { method: 'DELETE' });
  }

  async searchInvoices(input: InvoiceSearchInput): Promise<{ items: Invoice[]; total_items?: number; total_pages?: number }> {
    return this.request<{ items: Invoice[]; total_items?: number; total_pages?: number }>('/v2/invoicing/search-invoices', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async generateInvoiceNumber(): Promise<{ invoice_number: string }> {
    return this.request<{ invoice_number: string }>('/v2/invoicing/generate-next-invoice-number', { method: 'POST' });
  }

  async generateInvoiceQRCode(invoiceId: string, width?: number, height?: number): Promise<string> {
    const body = { width: width || 400, height: height || 400 };
    return this.request<string>(`/v2/invoicing/invoices/${invoiceId}/generate-qr-code`, { method: 'POST', body: JSON.stringify(body) });
  }

  // ===========================================================================
  // Disputes API
  // ===========================================================================

  async listDisputes(params?: ListDisputesInput): Promise<{ items: Dispute[]; total_items?: number; total_pages?: number }> {
    const queryParams = new URLSearchParams();
    if (params?.start_time) queryParams.set('start_time', params.start_time);
    if (params?.disputed_transaction_id) queryParams.set('disputed_transaction_id', params.disputed_transaction_id);
    if (params?.dispute_state) queryParams.set('dispute_state', params.dispute_state);
    if (params?.page_size) queryParams.set('page_size', String(params.page_size));
    if (params?.next_page_token) queryParams.set('next_page_token', params.next_page_token);
    const query = queryParams.toString();
    return this.request<{ items: Dispute[]; total_items?: number; total_pages?: number }>(`/v1/customer/disputes${query ? `?${query}` : ''}`);
  }

  async getDispute(disputeId: string): Promise<Dispute> {
    return this.request<Dispute>(`/v1/customer/disputes/${disputeId}`);
  }

  async acceptDispute(disputeId: string, input?: AcceptDisputeInput): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/accept-claim`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  async sendDisputeMessage(disputeId: string, message: string): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/send-message`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }

  async makeDisputeOffer(disputeId: string, input: MakeOfferInput): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/make-offer`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async escalateDispute(disputeId: string, note?: string): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/escalate`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    });
  }

  async provideDisputeEvidence(disputeId: string, input?: DisputeEvidence): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/provide-evidence`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  async acknowledgeReturnItem(disputeId: string, input: AcknowledgeReturnInput): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/acknowledge-return-item`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async appealDispute(disputeId: string, input?: AppealInput): Promise<void> {
    await this.request<void>(`/v1/customer/disputes/${disputeId}/appeal`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  // ===========================================================================
  // Transaction Search API
  // ===========================================================================

  async listTransactions(params: TransactionSearchParams): Promise<{ transaction_details: Transaction[]; total_items?: number; total_pages?: number }> {
    const queryParams = new URLSearchParams({ start_date: params.start_date, end_date: params.end_date });
    if (params.transaction_id) queryParams.set('transaction_id', params.transaction_id);
    if (params.transaction_type) queryParams.set('transaction_type', params.transaction_type);
    if (params.transaction_status) queryParams.set('transaction_status', params.transaction_status);
    if (params.transaction_amount) queryParams.set('transaction_amount', params.transaction_amount);
    if (params.transaction_currency) queryParams.set('transaction_currency', params.transaction_currency);
    if (params.payment_instrument_type) queryParams.set('payment_instrument_type', params.payment_instrument_type);
    if (params.store_id) queryParams.set('store_id', params.store_id);
    if (params.terminal_id) queryParams.set('terminal_id', params.terminal_id);
    if (params.fields) queryParams.set('fields', params.fields);
    if (params.balance_affecting_records_only) queryParams.set('balance_affecting_records_only', params.balance_affecting_records_only);
    if (params.page) queryParams.set('page', String(params.page));
    if (params.page_size) queryParams.set('page_size', String(params.page_size));
    return this.request<{ transaction_details: Transaction[]; total_items?: number; total_pages?: number }>(`/v1/reporting/transactions?${queryParams}`);
  }

  async getBalances(params?: { as_of_time?: string; currency_code?: string }): Promise<BalanceInfo> {
    const queryParams = new URLSearchParams();
    if (params?.currency_code) queryParams.set('currency_code', params.currency_code);
    if (params?.as_of_time) queryParams.set('as_of_time', params.as_of_time);
    const query = queryParams.toString();
    return this.request<BalanceInfo>(`/v1/reporting/balances${query ? `?${query}` : ''}`);
  }

  // ===========================================================================
  // Webhooks API
  // ===========================================================================

  async createWebhook(input: CreateWebhookInput): Promise<Webhook> {
    return this.request<Webhook>('/v1/notifications/webhooks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async listWebhooks(): Promise<{ webhooks: Webhook[] }> {
    return this.request<{ webhooks: Webhook[] }>('/v1/notifications/webhooks');
  }

  async getWebhook(webhookId: string): Promise<Webhook> {
    return this.request<Webhook>(`/v1/notifications/webhooks/${webhookId}`);
  }

  async updateWebhook(webhookId: string, patches: Array<{ op: string; path: string; value?: unknown }>): Promise<Webhook> {
    return this.request<Webhook>(`/v1/notifications/webhooks/${webhookId}`, {
      method: 'PATCH',
      body: JSON.stringify(patches),
    });
  }

  async deleteWebhook(webhookId: string): Promise<void> {
    await this.request<void>(`/v1/notifications/webhooks/${webhookId}`, { method: 'DELETE' });
  }

  async listWebhookEventTypes(): Promise<{ event_types: Array<{ name: string; description?: string }> }> {
    return this.request<{ event_types: Array<{ name: string; description?: string }> }>('/v1/notifications/webhooks-event-types');
  }

  async listWebhookEvents(params?: WebhookEventListInput): Promise<{ events: WebhookEvent[]; count?: number }> {
    const queryParams = new URLSearchParams();
    if (params?.page_size) queryParams.set('page_size', String(params.page_size));
    if (params?.start_time) queryParams.set('start_time', params.start_time);
    if (params?.end_time) queryParams.set('end_time', params.end_time);
    if (params?.transaction_id) queryParams.set('transaction_id', params.transaction_id);
    if (params?.event_type) queryParams.set('event_type', params.event_type);
    const query = queryParams.toString();
    return this.request<{ events: WebhookEvent[]; count?: number }>(`/v1/notifications/webhooks-events${query ? `?${query}` : ''}`);
  }

  async getWebhookEvent(eventId: string): Promise<WebhookEvent> {
    return this.request<WebhookEvent>(`/v1/notifications/webhooks-events/${eventId}`);
  }

  async resendWebhookEvent(eventId: string, webhook_ids?: string[]): Promise<void> {
    await this.request<void>(`/v1/notifications/webhooks-events/${eventId}/resend`, {
      method: 'POST',
      body: JSON.stringify({ webhook_ids }),
    });
  }

  async verifyWebhookSignature(input: VerifyWebhookInput): Promise<{ verification_status: 'SUCCESS' | 'FAILURE' }> {
    return this.request<{ verification_status: 'SUCCESS' | 'FAILURE' }>('/v1/notifications/verify-webhook-signature', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async simulateWebhookEvent(input: SimulateEventInput): Promise<WebhookEvent> {
    return this.request<WebhookEvent>('/v1/notifications/simulate-event', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  // ===========================================================================
  // Tracking API
  // ===========================================================================

  async addTracking(input: AddTrackingInput): Promise<Tracker> {
    return this.request<Tracker>('/v1/shipping/trackers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async addTrackingBatch(trackers: AddTrackingInput[]): Promise<{ tracker_identifiers: Tracker[]; errors?: Array<{ name?: string; message?: string; details?: unknown[] }> }> {
    return this.request<{ tracker_identifiers: Tracker[]; errors?: Array<{ name?: string; message?: string; details?: unknown[] }> }>('/v1/shipping/trackers-batch', {
      method: 'POST',
      body: JSON.stringify({ trackers }),
    });
  }

  async getTracking(transactionId: string, trackingNumber: string): Promise<Tracker> {
    return this.request<Tracker>(`/v1/shipping/trackers/${transactionId}-${trackingNumber}`);
  }

  async updateTracking(transactionId: string, trackingNumber: string, input: UpdateTrackingInput): Promise<void> {
    await this.request<void>(`/v1/shipping/trackers/${transactionId}-${trackingNumber}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }
}

// =============================================================================
// Factory Function
// =============================================================================

/**
 * Create a PayPal client instance with tenant-specific credentials.
 *
 * @param credentials - Tenant credentials parsed from request headers
 */
export function createPayPalClient(credentials: TenantCredentials): PayPalClient {
  return new PayPalClientImpl(credentials);
}
