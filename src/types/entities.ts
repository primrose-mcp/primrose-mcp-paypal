/**
 * PayPal Entity Types
 *
 * Type definitions for PayPal API entities.
 * Uses snake_case to match PayPal API response format.
 */

// =============================================================================
// Common Types
// =============================================================================

export interface Money {
  currency_code: string;
  value: string;
}

export interface Link {
  href: string;
  rel: string;
  method?: string;
}

export interface Address {
  address_line_1?: string;
  address_line_2?: string;
  admin_area_1?: string;
  admin_area_2?: string;
  postal_code?: string;
  country_code: string;
}

export interface Name {
  given_name?: string;
  surname?: string;
  full_name?: string;
}

export interface Phone {
  phone_type?: 'FAX' | 'HOME' | 'MOBILE' | 'OTHER' | 'PAGER';
  phone_number: {
    national_number: string;
  };
}

// =============================================================================
// Orders API Types
// =============================================================================

export type OrderIntent = 'CAPTURE' | 'AUTHORIZE';
export type OrderStatus = 'CREATED' | 'SAVED' | 'APPROVED' | 'VOIDED' | 'COMPLETED' | 'PAYER_ACTION_REQUIRED';

export interface PurchaseUnitAmount {
  currency_code: string;
  value: string;
  breakdown?: {
    item_total?: Money;
    shipping?: Money;
    handling?: Money;
    tax_total?: Money;
    insurance?: Money;
    shipping_discount?: Money;
    discount?: Money;
  };
}

export interface Item {
  name: string;
  quantity: string;
  unit_amount: Money;
  description?: string;
  sku?: string;
  category?: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS' | 'DONATION';
  tax?: Money;
}

export interface ShippingInfo {
  name?: { full_name: string };
  address?: Address;
}

export interface PurchaseUnit {
  reference_id?: string;
  description?: string;
  custom_id?: string;
  invoice_id?: string;
  soft_descriptor?: string;
  amount: PurchaseUnitAmount;
  items?: Item[];
  shipping?: ShippingInfo;
  payee?: { email_address?: string; merchant_id?: string };
  payments?: {
    authorizations?: Authorization[];
    captures?: Capture[];
    refunds?: Refund[];
  };
}

export interface PaymentSource {
  paypal?: {
    experience_context?: {
      payment_method_preference?: string;
      brand_name?: string;
      locale?: string;
      landing_page?: string;
      shipping_preference?: string;
      user_action?: string;
      return_url?: string;
      cancel_url?: string;
    };
  };
  card?: {
    name?: string;
    number?: string;
    expiry?: string;
    security_code?: string;
    billing_address?: Address;
  };
}

export interface Order {
  id: string;
  status: OrderStatus;
  intent?: OrderIntent;
  purchase_units?: PurchaseUnit[];
  payment_source?: PaymentSource;
  payer?: {
    payer_id?: string;
    email_address?: string;
    name?: Name;
    phone?: Phone;
    address?: Address;
  };
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface CreateOrderInput {
  intent: OrderIntent;
  purchase_units: Array<{
    reference_id?: string;
    description?: string;
    custom_id?: string;
    invoice_id?: string;
    soft_descriptor?: string;
    amount: {
      currency_code: string;
      value: string;
      breakdown?: {
        item_total?: Money;
        shipping?: Money;
        handling?: Money;
        tax_total?: Money;
        insurance?: Money;
        shipping_discount?: Money;
        discount?: Money;
      };
    };
    items?: Array<{
      name: string;
      quantity: string;
      unit_amount: Money;
      description?: string;
      sku?: string;
      category?: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS' | 'DONATION';
      tax?: Money;
    }>;
    shipping?: ShippingInfo;
    payee?: { email_address?: string; merchant_id?: string };
  }>;
  payment_source?: PaymentSource;
  application_context?: {
    brand_name?: string;
    locale?: string;
    landing_page?: 'LOGIN' | 'BILLING' | 'NO_PREFERENCE';
    shipping_preference?: 'GET_FROM_FILE' | 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
    user_action?: 'CONTINUE' | 'PAY_NOW';
    return_url?: string;
    cancel_url?: string;
  };
}

// =============================================================================
// Payments API Types (Authorizations, Captures, Refunds)
// =============================================================================

export type AuthorizationStatus = 'CREATED' | 'CAPTURED' | 'DENIED' | 'EXPIRED' | 'PARTIALLY_CAPTURED' | 'VOIDED' | 'PENDING';
export type CaptureStatus = 'COMPLETED' | 'DECLINED' | 'PARTIALLY_REFUNDED' | 'PENDING' | 'REFUNDED' | 'FAILED';
export type RefundStatus = 'CANCELLED' | 'FAILED' | 'PENDING' | 'COMPLETED';

export interface Authorization {
  id: string;
  status: AuthorizationStatus;
  status_details?: { reason?: string };
  amount: Money;
  invoice_id?: string;
  custom_id?: string;
  seller_protection?: {
    status: string;
    dispute_categories?: string[];
  };
  expiration_time?: string;
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface Capture {
  id: string;
  status: CaptureStatus;
  status_details?: { reason?: string };
  amount: Money;
  final_capture?: boolean;
  seller_protection?: {
    status: string;
    dispute_categories?: string[];
  };
  seller_receivable_breakdown?: {
    gross_amount: Money;
    paypal_fee?: Money;
    net_amount: Money;
  };
  invoice_id?: string;
  custom_id?: string;
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface Refund {
  id: string;
  status: RefundStatus;
  status_details?: { reason?: string };
  amount?: Money;
  invoice_id?: string;
  note_to_payer?: string;
  seller_payable_breakdown?: {
    gross_amount: Money;
    paypal_fee?: Money;
    net_amount: Money;
    total_refunded_amount?: Money;
  };
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface CaptureAuthorizationInput {
  amount?: Money;
  invoice_id?: string;
  final_capture?: boolean;
  note_to_payer?: string;
  soft_descriptor?: string;
}

export interface RefundCaptureInput {
  amount?: Money;
  invoice_id?: string;
  note_to_payer?: string;
}

// =============================================================================
// Payouts API Types
// =============================================================================

export type PayoutBatchStatus = 'DENIED' | 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'CANCELED';
export type PayoutItemStatus = 'SUCCESS' | 'FAILED' | 'PENDING' | 'UNCLAIMED' | 'RETURNED' | 'ONHOLD' | 'BLOCKED' | 'REFUNDED' | 'REVERSED';

export interface PayoutSenderBatchHeader {
  sender_batch_id: string;
  email_subject?: string;
  email_message?: string;
  recipient_type?: 'EMAIL' | 'PHONE' | 'PAYPAL_ID';
}

export interface PayoutItem {
  recipient_type: 'EMAIL' | 'PHONE' | 'PAYPAL_ID';
  receiver: string;
  amount: { value: string; currency: string };
  note?: string;
  sender_item_id?: string;
  recipient_wallet?: 'PAYPAL' | 'VENMO';
}

export interface PayoutBatch {
  batch_header: {
    payout_batch_id: string;
    batch_status: PayoutBatchStatus;
    sender_batch_header: PayoutSenderBatchHeader;
    time_created?: string;
    time_completed?: string;
    funding_source?: string;
    amount?: { value: string; currency: string };
    fees?: { value: string; currency: string };
  };
  items?: PayoutItemDetail[];
  links?: Link[];
}

export interface PayoutItemDetail {
  payout_item_id: string;
  transaction_id?: string;
  transaction_status: PayoutItemStatus;
  payout_item_fee?: { value: string; currency: string };
  payout_batch_id: string;
  sender_item_id?: string;
  recipient_type?: string;
  amount: { value: string; currency: string };
  note?: string;
  receiver: string;
  time_processed?: string;
  links?: Link[];
}

export interface CreatePayoutInput {
  sender_batch_header: PayoutSenderBatchHeader;
  items: PayoutItem[];
}

// =============================================================================
// Subscriptions API Types
// =============================================================================

export type PlanStatus = 'CREATED' | 'INACTIVE' | 'ACTIVE';
export type SubscriptionStatus = 'APPROVAL_PENDING' | 'APPROVED' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED';

export interface BillingCycle {
  frequency: { interval_unit: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR'; interval_count: number };
  tenure_type: 'REGULAR' | 'TRIAL';
  sequence: number;
  total_cycles?: number;
  pricing_scheme: {
    fixed_price: Money;
  };
}

export interface PaymentPreferences {
  auto_bill_outstanding?: boolean;
  setup_fee?: Money;
  setup_fee_failure_action?: 'CONTINUE' | 'CANCEL';
  payment_failure_threshold?: number;
}

export interface Plan {
  id: string;
  product_id?: string;
  name?: string;
  status?: PlanStatus;
  description?: string;
  billing_cycles?: BillingCycle[];
  payment_preferences?: PaymentPreferences;
  taxes?: { percentage: string; inclusive: boolean };
  quantity_supported?: boolean;
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface CreatePlanInput {
  product_id: string;
  name: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
  billing_cycles: BillingCycle[];
  payment_preferences?: PaymentPreferences;
  taxes?: { percentage: string; inclusive: boolean };
  quantity_supported?: boolean;
}

export interface Subscription {
  id: string;
  plan_id?: string;
  status?: SubscriptionStatus;
  status_update_time?: string;
  start_time?: string;
  quantity?: string;
  shipping_amount?: Money;
  subscriber?: {
    name?: Name;
    email_address?: string;
    payer_id?: string;
    shipping_address?: { name?: { full_name: string }; address?: Address };
  };
  billing_info?: {
    outstanding_balance?: Money;
    cycle_executions?: Array<{
      tenure_type: string;
      sequence: number;
      cycles_completed: number;
      cycles_remaining?: number;
      total_cycles?: number;
    }>;
    last_payment?: { amount: Money; time: string };
    next_billing_time?: string;
    failed_payments_count?: number;
  };
  custom_id?: string;
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface CreateSubscriptionInput {
  plan_id: string;
  start_time?: string;
  quantity?: string;
  shipping_amount?: Money;
  custom_id?: string;
  subscriber?: {
    name?: { given_name?: string; surname?: string };
    email_address?: string;
    shipping_address?: { name?: { full_name: string }; address?: Address };
  };
  application_context?: {
    brand_name?: string;
    locale?: string;
    shipping_preference?: 'GET_FROM_FILE' | 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS';
    user_action?: 'CONTINUE' | 'SUBSCRIBE_NOW';
    payment_method?: { payer_selected?: string; payee_preferred?: string };
    return_url?: string;
    cancel_url?: string;
  };
}

// =============================================================================
// Catalog Products API Types
// =============================================================================

export type ProductType = 'PHYSICAL' | 'DIGITAL' | 'SERVICE';
export type ProductCategory = string;

export interface Product {
  id: string;
  name?: string;
  description?: string;
  type?: ProductType;
  category?: ProductCategory;
  image_url?: string;
  home_url?: string;
  create_time?: string;
  update_time?: string;
  links?: Link[];
}

export interface CreateProductInput {
  name: string;
  description?: string;
  type: ProductType;
  category?: ProductCategory;
  image_url?: string;
  home_url?: string;
}

// =============================================================================
// Invoicing API Types
// =============================================================================

export type InvoiceStatus = 'DRAFT' | 'SENT' | 'SCHEDULED' | 'PAID' | 'MARKED_AS_PAID' | 'CANCELLED' | 'REFUNDED' | 'PARTIALLY_PAID' | 'PARTIALLY_REFUNDED' | 'MARKED_AS_REFUNDED' | 'UNPAID' | 'PAYMENT_PENDING';

export interface InvoicerInfo {
  business_name?: string;
  name?: Name;
  email_address?: string;
  phones?: Phone[];
  website?: string;
  tax_id?: string;
  additional_notes?: string;
  logo_url?: string;
}

export interface RecipientInfo {
  billing_info?: {
    business_name?: string;
    name?: { full_name?: string };
    email_address?: string;
    phones?: Phone[];
    additional_info?: string;
    address?: Address;
  };
  shipping_info?: {
    business_name?: string;
    name?: Name;
    address?: Address;
  };
}

export interface InvoiceItem {
  name: string;
  quantity: string;
  unit_amount: Money;
  description?: string;
  tax?: { name: string; percent: string; amount?: Money };
  discount?: { percent?: string; amount?: Money };
  unit_of_measure?: string;
  item_date?: string;
}

export interface Invoice {
  id: string;
  status?: InvoiceStatus;
  detail?: {
    invoice_number?: string;
    reference?: string;
    invoice_date?: string;
    currency_code: string;
    note?: string;
    terms_and_conditions?: string;
    memo?: string;
    payment_term?: { term_type?: string; due_date?: string };
  };
  invoicer?: InvoicerInfo;
  primary_recipients?: RecipientInfo[];
  items?: InvoiceItem[];
  configuration?: {
    allow_tip?: boolean;
    tax_calculated_after_discount?: boolean;
    tax_inclusive?: boolean;
    partial_payment?: { allow_partial_payment?: boolean; minimum_amount_due?: Money };
  };
  amount?: {
    currency_code: string;
    value: string;
    breakdown?: {
      item_total?: Money;
      discount?: Money;
      tax_total?: Money;
      shipping?: Money;
      custom?: Money;
    };
  };
  due_amount?: Money;
  payments?: {
    paid_amount?: Money;
    transactions?: Array<{
      type: string;
      payment_id?: string;
      payment_date: string;
      method: string;
      amount: Money;
      note?: string;
    }>;
  };
  refunds?: {
    refund_amount?: Money;
    transactions?: Array<{
      type: string;
      refund_id?: string;
      refund_date: string;
      method: string;
      amount: Money;
    }>;
  };
  links?: Link[];
}

export interface CreateInvoiceInput {
  detail: {
    invoice_number?: string;
    reference?: string;
    invoice_date?: string;
    currency_code: string;
    note?: string;
    terms_and_conditions?: string;
    memo?: string;
    payment_term?: { term_type?: string; due_date?: string };
  };
  invoicer?: InvoicerInfo;
  primary_recipients?: RecipientInfo[];
  items?: InvoiceItem[];
  configuration?: {
    allow_tip?: boolean;
    tax_calculated_after_discount?: boolean;
    tax_inclusive?: boolean;
    partial_payment?: { allow_partial_payment?: boolean; minimum_amount_due?: Money };
  };
  amount?: {
    breakdown?: {
      discount?: { invoice_discount?: { percent?: string; amount?: Money } };
      shipping?: Money;
      custom?: { label?: string; amount?: Money };
    };
  };
}

export interface InvoiceNotificationInput {
  subject?: string;
  note?: string;
  send_to_invoicer?: boolean;
  send_to_recipient?: boolean;
  additional_recipients?: string[];
}

export interface InvoiceSearchInput {
  recipient_email?: string;
  recipient_full_name?: string;
  invoice_number?: string;
  status?: string[];
  reference?: string;
  currency_code?: string;
  memo?: string;
  page?: number;
  page_size?: number;
}

export interface InvoicePaymentInput {
  method: string;
  payment_date?: string;
  note?: string;
  amount: Money;
}

export interface InvoiceRefundInput {
  method: string;
  refund_date?: string;
  amount: Money;
}

// =============================================================================
// Disputes API Types
// =============================================================================

export type DisputeStatus = 'OPEN' | 'WAITING_FOR_BUYER_RESPONSE' | 'WAITING_FOR_SELLER_RESPONSE' | 'UNDER_REVIEW' | 'RESOLVED' | 'OTHER';
export type DisputeReason = 'MERCHANDISE_OR_SERVICE_NOT_RECEIVED' | 'MERCHANDISE_OR_SERVICE_NOT_AS_DESCRIBED' | 'UNAUTHORISED' | 'CREDIT_NOT_PROCESSED' | 'DUPLICATE_TRANSACTION' | 'INCORRECT_AMOUNT' | 'PAYMENT_BY_OTHER_MEANS' | 'CANCELED_RECURRING_BILLING' | 'PROBLEM_WITH_REMITTANCE' | 'OTHER';
export type DisputeLifecycleStage = 'INQUIRY' | 'CHARGEBACK' | 'PRE_ARBITRATION' | 'ARBITRATION';

export interface Dispute {
  dispute_id: string;
  create_time?: string;
  update_time?: string;
  reason?: DisputeReason;
  status?: DisputeStatus;
  dispute_life_cycle_stage?: DisputeLifecycleStage;
  dispute_channel?: 'INTERNAL' | 'EXTERNAL';
  dispute_amount?: Money;
  dispute_outcome?: {
    outcome_code?: string;
    amount_refunded?: Money;
  };
  messages?: Array<{
    posted_by?: string;
    time_posted?: string;
    content?: string;
    documents?: Array<{ name?: string; url?: string }>;
  }>;
  seller_response_due_date?: string;
  links?: Link[];
}

export interface ListDisputesInput {
  start_time?: string;
  disputed_transaction_id?: string;
  page_size?: number;
  next_page_token?: string;
  dispute_state?: string;
}

export interface AcceptDisputeInput {
  note?: string;
  accept_claim_reason?: string;
  refund_amount?: Money;
}

export interface MakeOfferInput {
  note: string;
  offer_type: string;
  offer_amount?: Money;
}

export interface DisputeEvidence {
  evidence_type?: string;
  notes?: string;
  evidence_info?: Record<string, unknown>;
}

export interface AcknowledgeReturnInput {
  note: string;
  acknowledgement_type: string;
}

export interface AppealInput {
  appeal_reason?: string;
  notes?: string;
  evidences?: DisputeEvidence[];
}

// =============================================================================
// Transaction Search API Types
// =============================================================================

export interface Transaction {
  transaction_info?: {
    paypal_account_id?: string;
    transaction_id?: string;
    transaction_event_code?: string;
    transaction_initiation_date?: string;
    transaction_updated_date?: string;
    transaction_amount?: Money;
    fee_amount?: Money;
    insurance_amount?: Money;
    shipping_amount?: Money;
    shipping_discount_amount?: Money;
    transaction_status?: string;
    transaction_subject?: string;
    transaction_note?: string;
    payment_tracking_id?: string;
    bank_reference_id?: string;
    ending_balance?: Money;
    available_balance?: Money;
    invoice_id?: string;
    custom_field?: string;
    protection_eligibility?: string;
  };
  payer_info?: {
    account_id?: string;
    email_address?: string;
    address_status?: string;
    payer_status?: string;
    payer_name?: Name;
    country_code?: string;
  };
  shipping_info?: {
    name?: string;
    address?: Address;
  };
  cart_info?: {
    item_details?: Array<{
      item_name?: string;
      item_description?: string;
      item_quantity?: string;
      item_unit_price?: Money;
      item_amount?: Money;
      tax_amounts?: Array<{ tax_amount?: Money }>;
      total_item_amount?: Money;
      invoice_number?: string;
    }>;
  };
}

export interface TransactionSearchParams {
  start_date: string;
  end_date: string;
  transaction_id?: string;
  transaction_type?: string;
  transaction_status?: string;
  transaction_amount?: string;
  transaction_currency?: string;
  payment_instrument_type?: string;
  store_id?: string;
  terminal_id?: string;
  fields?: string;
  balance_affecting_records_only?: string;
  page?: number;
  page_size?: number;
}

export interface BalanceInfo {
  balances: Array<{
    currency: string;
    primary?: boolean;
    total_balance?: Money;
    available_balance?: Money;
    withheld_balance?: Money;
  }>;
  account_id?: string;
  as_of_time?: string;
  last_refresh_time?: string;
}

// =============================================================================
// Webhooks API Types
// =============================================================================

export interface Webhook {
  id: string;
  url?: string;
  event_types?: Array<{ name: string; description?: string }>;
  links?: Link[];
}

export interface WebhookEvent {
  id: string;
  create_time?: string;
  resource_type?: string;
  event_type: string;
  summary?: string;
  resource?: Record<string, unknown>;
  links?: Link[];
}

export interface CreateWebhookInput {
  url: string;
  event_types: Array<{ name: string }>;
}

export interface WebhookEventListInput {
  page_size?: number;
  start_time?: string;
  end_time?: string;
  transaction_id?: string;
  event_type?: string;
}

export interface VerifyWebhookInput {
  auth_algo: string;
  cert_url: string;
  transmission_id: string;
  transmission_sig: string;
  transmission_time: string;
  webhook_id: string;
  webhook_event: Record<string, unknown>;
}

export interface SimulateEventInput {
  webhook_id?: string;
  url?: string;
  event_type: string;
  resource_version?: string;
}

// =============================================================================
// Tracking API Types
// =============================================================================

export type TrackingStatus = 'SHIPPED' | 'ON_HOLD' | 'DELIVERED' | 'CANCELLED';
export type ShipmentDirection = 'FORWARD' | 'RETURN';

export interface Tracker {
  transaction_id: string;
  tracking_number?: string;
  status?: TrackingStatus;
  carrier?: string;
  carrier_name_other?: string;
  shipment_date?: string;
  last_updated_time?: string;
  shipment_direction?: ShipmentDirection;
  shipment_uploader?: 'MERCHANT' | 'CONSUMER' | 'PARTNER';
  links?: Link[];
}

export interface AddTrackingInput {
  transaction_id: string;
  tracking_number: string;
  status: TrackingStatus;
  carrier: string;
  carrier_name_other?: string;
  shipment_date?: string;
  shipment_direction?: ShipmentDirection;
  notify_buyer?: boolean;
}

export interface UpdateTrackingInput {
  carrier?: string;
  carrier_name_other?: string;
  status?: TrackingStatus;
  notify_buyer?: boolean;
}

// =============================================================================
// Response Format
// =============================================================================

export type ResponseFormat = 'json' | 'markdown';

// =============================================================================
// Pagination
// =============================================================================

export interface PaginationParams {
  page?: number;
  page_size?: number;
  total_required?: boolean;
  fields?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total_items?: number;
  total_pages?: number;
  links?: Link[];
}
