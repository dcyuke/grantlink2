import { NextResponse } from 'next/server'
import { Resend } from 'resend'
import { getOpportunityBySlug } from '@/lib/data'
import { generateICS } from '@/lib/calendar'
import { sendEmail } from '@/lib/email'
import { buildGrantEmail } from '@/lib/grant-email'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { hasSetDeadline, isOpenForApplications } from '@/lib/utils'
import { emailGrantSchema } from '@/types/email-signup'

/**
 * Email one grant to whoever asks for it. Nobody has to log in, so anyone can
 * enter any address: the message is always one of our own listings, never text
 * from the request, and both the sender and the recipient are rate limited.
 */
export async function POST(request: Request) {
  const tooMany = () =>
    NextResponse.json({ error: 'Too many emails. Please try again in an hour.' }, { status: 429 })

  if (!checkRateLimit(`email-grant:${getClientIp(request)}`, { max: 15, windowSeconds: 3600 }).success) {
    return tooMany()
  }

  const parsed = emailGrantSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    const badEmail = parsed.error.issues.some((issue) => issue.path[0] === 'email')
    return NextResponse.json(
      { error: badEmail ? 'Please enter a valid email address' : 'Invalid request' },
      { status: 400 }
    )
  }
  const { email, slug } = parsed.data

  if (!checkRateLimit(`email-grant-to:${email.toLowerCase()}`, { max: 10, windowSeconds: 3600 }).success) {
    return tooMany()
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) {
    console.error('[Email grant] RESEND_API_KEY is not set')
    return NextResponse.json({ error: 'Email is unavailable right now' }, { status: 500 })
  }

  try {
    const grant = await getOpportunityBySlug(slug)
    if (!grant || !isOpenForApplications(grant)) {
      return NextResponse.json({ error: 'This grant is no longer open' }, { status: 404 })
    }

    // The calendar file carries its own alerts, 7 days and 1 day before
    const attachments =
      grant.deadline_date && hasSetDeadline(grant)
        ? [
            {
              filename: 'grant-deadline.ics',
              contentType: 'text/calendar',
              content: Buffer.from(
                generateICS({
                  title: `Grant deadline: ${grant.title}`,
                  description: `${grant.funder_name ?? 'Grant'} application deadline. Check the exact time with the funder.`,
                  date: grant.deadline_date,
                  url: `https://www.grantlink.org/opportunity/${grant.slug}`,
                })
              ).toString('base64'),
            },
          ]
        : undefined

    await sendEmail(new Resend(apiKey), {
      from: 'GrantLink <hello@grantlink.org>',
      to: [email],
      replyTo: 'grantlinkfeedback@gmail.com',
      ...buildGrantEmail(grant),
      attachments,
    })
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[Email grant] Failed:', err)
    return NextResponse.json({ error: 'The email could not be sent. Please try again.' }, { status: 500 })
  }
}
