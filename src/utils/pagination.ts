/**
 * Pagination Utilities
 *
 * Helpers for handling pagination across PayPal APIs.
 */

import type { PaginationParams, PaginatedResponse } from '../types/entities.js';

/**
 * Default pagination settings
 */
export const PAGINATION_DEFAULTS = {
  page_size: 20,
  max_page_size: 100,
} as const;

/**
 * Normalize pagination parameters
 */
export function normalizePaginationParams(
  params?: PaginationParams,
  maxPageSize = PAGINATION_DEFAULTS.max_page_size
): PaginationParams {
  return {
    page: params?.page || 1,
    page_size: Math.min(params?.page_size || PAGINATION_DEFAULTS.page_size, maxPageSize),
    total_required: params?.total_required,
    fields: params?.fields,
  };
}

/**
 * Create an empty paginated response
 */
export function emptyPaginatedResponse<T>(): PaginatedResponse<T> {
  return {
    items: [],
    total_items: 0,
    total_pages: 0,
  };
}

/**
 * Create a paginated response from an array
 */
export function createPaginatedResponse<T>(
  items: T[],
  options: {
    total_items?: number;
    total_pages?: number;
  } = {}
): PaginatedResponse<T> {
  return {
    items,
    total_items: options.total_items,
    total_pages: options.total_pages,
  };
}

/**
 * Calculate if there are more pages
 */
export function hasMorePages(page: number, pageSize: number, totalItems: number): boolean {
  return page * pageSize < totalItems;
}

/**
 * Calculate total pages
 */
export function calculateTotalPages(totalItems: number, pageSize: number): number {
  return Math.ceil(totalItems / pageSize);
}

/**
 * Build query params for pagination
 */
export function buildPaginationQueryParams(params: PaginationParams): URLSearchParams {
  const queryParams = new URLSearchParams();

  if (params.page) {
    queryParams.set('page', String(params.page));
  }

  if (params.page_size) {
    queryParams.set('page_size', String(params.page_size));
  }

  if (params.total_required) {
    queryParams.set('total_required', 'true');
  }

  if (params.fields) {
    queryParams.set('fields', params.fields);
  }

  return queryParams;
}
