import { z } from "zod";

export const createOrderSchema = z.object({
  restaurant_id: z.guid(),
  delivery_address: z.string().trim().min(1),
  payment_method: z.string().optional(),
  items: z
    .array(
      z.object({
        menu_item_id: z.guid(),
        quantity: z.number().int().positive(),
        special_instructions: z.string().optional(),
      })
    )
    .min(1),
  customer_comment: z.string().optional(),
  delivery_latitude: z.number().min(-90).max(90).optional(),
  delivery_longitude: z.number().min(-180).max(180).optional(),
});

export const createGroceryOrderSchema = z.object({
  delivery_address: z.string().trim().min(1),
  payment_method: z.string().optional(),
  items: z
    .array(
      z.object({
        product_id: z.guid(),
        quantity: z.number().int().positive(),
        special_instructions: z.string().optional(),
      })
    )
    .min(1),
  customer_comment: z.string().optional(),
  delivery_latitude: z.number().min(-90).max(90).optional(),
  delivery_longitude: z.number().min(-180).max(180).optional(),
});
