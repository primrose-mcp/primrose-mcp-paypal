/**
 * Products Tools
 *
 * MCP tools for PayPal Catalog Products API v1.
 */

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { PayPalClient } from '../client.js';
import { formatError, formatResponse } from '../utils/formatters.js';

/**
 * Register all product-related tools
 */
export function registerProductTools(server: McpServer, client: PayPalClient): void {
  // ===========================================================================
  // Create Product
  // ===========================================================================
  server.tool(
    'paypal_create_product',
    `Create a catalog product for use with billing plans.

Args:
  - name: Product name (required)
  - type: Product type - 'PHYSICAL', 'DIGITAL', or 'SERVICE' (required)
  - description: Product description (optional)
  - category: Product category (optional, e.g., 'SOFTWARE', 'SERVICES')
  - image_url: Product image URL (optional)
  - home_url: Product home page URL (optional)

Returns:
  The created product with ID.`,
    {
      name: z.string().describe('Product name'),
      type: z.enum(['PHYSICAL', 'DIGITAL', 'SERVICE']).describe('Product type'),
      description: z.string().optional().describe('Product description'),
      category: z.string().optional().describe('Product category'),
      image_url: z.string().optional().describe('Product image URL'),
      home_url: z.string().optional().describe('Product home page URL'),
    },
    async ({ name, type, description, category, image_url, home_url }) => {
      try {
        const product = await client.createProduct({
          name,
          type,
          description,
          category,
          image_url,
          home_url,
        });
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Product created', product }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // List Products
  // ===========================================================================
  server.tool(
    'paypal_list_products',
    `List catalog products.

Args:
  - page: Page number (optional)
  - page_size: Items per page (optional)
  - format: Response format ('json' or 'markdown')

Returns:
  Paginated list of products.`,
    {
      page: z.number().int().optional().describe('Page number'),
      page_size: z.number().int().optional().describe('Items per page'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ page, page_size, format }) => {
      try {
        const result = await client.listProducts({ page, page_size });
        return formatResponse(result, format, 'products');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Get Product
  // ===========================================================================
  server.tool(
    'paypal_get_product',
    `Get details of a catalog product.

Args:
  - product_id: The product ID
  - format: Response format ('json' or 'markdown')

Returns:
  Product details including name, type, and description.`,
    {
      product_id: z.string().describe('Product ID'),
      format: z.enum(['json', 'markdown']).default('json'),
    },
    async ({ product_id, format }) => {
      try {
        const product = await client.getProduct(product_id);
        return formatResponse(product, format, 'product');
      } catch (error) {
        return formatError(error);
      }
    }
  );

  // ===========================================================================
  // Update Product
  // ===========================================================================
  server.tool(
    'paypal_update_product',
    `Update a catalog product with patch operations.

Args:
  - product_id: The product ID to update
  - op: Patch operation type
  - path: JSON Pointer path to update (e.g., '/description')
  - value: New value as JSON string

Returns:
  Confirmation of update.`,
    {
      product_id: z.string().describe('Product ID'),
      op: z.enum(['add', 'remove', 'replace']).describe('Patch operation'),
      path: z.string().describe('JSON Pointer path'),
      value: z.string().optional().describe('New value as JSON string'),
    },
    async ({ product_id, op, path, value }) => {
      try {
        const parsedValue = value ? JSON.parse(value) : undefined;
        await client.updateProduct(product_id, [{ op, path, value: parsedValue }]);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ success: true, message: 'Product updated' }, null, 2),
            },
          ],
        };
      } catch (error) {
        return formatError(error);
      }
    }
  );
}
