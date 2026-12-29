import type { CreateEmailOptions, Resend } from 'resend'

const MAX_ATTEMPTS = 3
const RETRY_DELAY_MS = 1000

/**
 * Send one email, throwing if Resend rejects it. The Resend client returns
 * errors instead of throwing them, so a bare `await resend.emails.send()`
 * treats a rejected email as sent. Waits and retries when rate limited.
 */
export async function sendEmail(resend: Resend, email: CreateEmailOptions): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    const { error } = await resend.emails.send(email)
    if (!error) return
    if (error.name !== 'rate_limit_exceeded' || attempt === MAX_ATTEMPTS) {
      throw new Error(`${error.name}: ${error.message}`)
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt))
  }
}
