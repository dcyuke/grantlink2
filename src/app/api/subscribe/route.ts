import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { createAdminClient } from '@/lib/supabase/admin'
import { FOCUS_AREAS } from '@/lib/constants'
import { sendEmail } from '@/lib/email'
import { emailButton, emailLayout } from '@/lib/grant-email'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { escapeHtml } from '@/lib/utils'
import { emailSignupSchema } from '@/types/email-signup'

/** Sign up for the weekly email of new grants. */
export async function POST(request: Request) {
  if (!checkRateLimit(`subscribe:${getClientIp(request)}`, { max: 5, windowSeconds: 60 }).success) {
    return NextResponse.json({ error: 'Too many requests. Please try again later.' }, { status: 429 })
  }

  const parsed = emailSignupSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 })
  }

  const email = parsed.data.email.toLowerCase()
  const areas = FOCUS_AREAS.filter((area) => parsed.data.focusAreas?.includes(area.slug))

  try {
    const supabase = createAdminClient()

    const { data: existing, error: existingError } = await supabase
      .from('email_subscribers')
      .select('is_active')
      .eq('email', email)
      .maybeSingle()
    if (existingError) throw new Error(existingError.message)

    const { data: subscriber, error } = await supabase
      .from('email_subscribers')
      .upsert(
        {
          email,
          alert_preference: areas.length > 0 ? 'similar_only' : 'all_grants',
          focus_areas: areas.map((area) => area.slug),
          is_active: true,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      )
      .select('unsubscribe_token')
      .single()
    if (error) throw new Error(error.message)

    // Already on the list: their choices are saved, no second welcome needed
    if (!existing?.is_active) {
      await sendWelcome(email, areas.map((area) => area.name), subscriber.unsubscribe_token)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[Subscribe] Failed:', err)
    return NextResponse.json({ error: 'That didn’t work. Please try again.' }, { status: 500 })
  }
}

/** The signup is already saved by now, so a failed welcome email is only logged. */
async function sendWelcome(email: string, areaNames: string[], unsubscribeToken: string) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('[Subscribe] RESEND_API_KEY is not set')
    return
  }

  const what = areaNames.length > 0 ? `new grants for ${areaNames.join(', ')}` : 'new grants'
  try {
    await sendEmail(new Resend(apiKey), {
      from: 'GrantLink <hello@grantlink.org>',
      to: [email],
      replyTo: 'grantlinkfeedback@gmail.com',
      subject: 'You’re signed up for new grants from GrantLink',
      html: emailLayout(
        `
          <h1 style="font-family: Georgia, serif; font-size: 22px; margin: 0 0 12px;">You’re signed up</h1>
          <p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">Every Monday we’ll send you ${escapeHtml(what)}, with deadlines and amounts. If nothing new came in that week, we won’t email.</p>
          ${emailButton('Browse open grants', 'https://www.grantlink.org/search')}`,
        `<a href="https://www.grantlink.org/api/unsubscribe?token=${unsubscribeToken}" style="color: #66756b;">Unsubscribe</a> at any time.`
      ),
    })
  } catch (err) {
    console.error('[Subscribe] Welcome email failed:', err)
  }
}
