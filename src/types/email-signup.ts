import { z } from 'zod'

const emailSchema = z.string().trim().max(254).email('Please enter a valid email address')

export const emailSignupSchema = z.object({
  email: emailSchema,
  focusAreas: z.array(z.string()).max(30).optional(),
})

export const emailGrantSchema = z.object({
  email: emailSchema,
  slug: z.string().min(1).max(200),
})
