import { z } from "zod";

export const reviewSchema = z
  .object({
    rating: z.number().int().min(1).max(5),
    testimonial: z.string().trim().max(1000).optional(),
    name: z.string().trim().max(80).optional(),
    // Honeypot: bots fill it, humans never see it.
    website: z.string().max(0).optional(),
  })
  .strict();

export type ReviewInput = z.infer<typeof reviewSchema>;
