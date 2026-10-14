import { z } from "zod";

export const menuSchema = z.object({
    restaurant_id: z.guid(),
    name: z.string().trim().min(1),
    price: z.number().min(0),
    category: z.string().trim().min(1),
    description: z.string().optional(),
    image_url: z.string().optional(),
    preparation_time_minutes: z.number().int().positive().optional(),
});

export const updateMenuSchema = menuSchema
    .partial()
    .omit({ restaurant_id: true })
    .extend({ is_available: z.boolean().optional() });
