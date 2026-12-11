
import { z } from "zod";

export const plantIdSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(200);

export const levelNumberSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(200);

export const plantListSchema = z.object({
  page: z.coerce.number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce.number()
    .int()
    .min(1)
    .max(100)
    .default(12),

  search: z.string()
    .trim()
    .max(100)
    .optional(),

  category: z.string()
    .trim()
    .max(100)
    .optional(),

  sort: z.enum([
    "id",
    "name",
    "scientificName",
    "category"
  ]).default("id"),

  order: z.enum([
    "asc",
    "desc"
  ]).default("asc")
}).strict();

export const plantSearchSchema =
  plantListSchema.extend({
    search: z.string()
      .trim()
      .min(1, "Search term is required")
      .max(100)
  });

export type PlantListInput =
  z.infer<typeof plantListSchema>;
