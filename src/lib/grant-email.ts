import type { OpportunityDetail } from '@/types/opportunity'
import { deadlineLabel, escapeHtml, formatAmountRange, formatDate, opensLater } from '@/lib/utils'

const SITE = 'https://www.grantlink.org'

/** Shared frame for the emails GrantLink sends. Both arguments are trusted HTML. */
export function emailLayout(content: string, footer: string): string {
  return `
    <div style="background-color: #f6f8f4; padding: 32px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f2d24;">
      <div style="max-width: 560px; margin: 0 auto;">
        <p style="font-family: Georgia, serif; font-size: 22px; font-weight: 700; margin: 0 0 20px;">Grant<span style="color: #2f6b45;">Link</span></p>
        <div style="background-color: #ffffff; border-radius: 12px; padding: 28px;">${content}</div>
        <p style="color: #66756b; font-size: 12px; line-height: 1.6; margin: 20px 0 0;">${footer}</p>
      </div>
    </div>`
}

export function emailButton(label: string, href: string): string {
  return `<a href="${escapeHtml(href)}" style="display: inline-block; background-color: #2f6b45; color: #ffffff; font-size: 15px; font-weight: 600; text-decoration: none; padding: 12px 22px; border-radius: 8px;">${escapeHtml(label)}</a>`
}

export function buildGrantEmail(grant: OpportunityDetail): { subject: string; html: string; text: string } {
  const pageUrl = `${SITE}/opportunity/${grant.slug}`
  const applyUrl = grant.application_url ?? pageUrl
  const opens = opensLater(grant)

  const facts: [string, string][] = [
    ...(opens ? ([['Opens', formatDate(opens)]] as [string, string][]) : []),
    ['Deadline', deadlineLabel(grant)],
    ['Amount', formatAmountRange(grant.amount_min, grant.amount_max, grant.amount_exact, grant.amount_display)],
    ['Where', grant.geo_scope_display ?? 'See funder’s page'],
  ]

  const rows = facts
    .map(
      ([label, value]) =>
        `<tr><td style="padding: 6px 16px 6px 0; color: #66756b; font-size: 14px; vertical-align: top;">${label}</td><td style="padding: 6px 0; font-size: 14px; font-weight: 600;">${escapeHtml(value)}</td></tr>`
    )
    .join('')

  const html = emailLayout(
    `
      <h1 style="font-family: Georgia, serif; font-size: 22px; line-height: 1.3; margin: 0 0 6px;">${escapeHtml(grant.title)}</h1>
      ${grant.funder_name ? `<p style="color: #66756b; font-size: 15px; margin: 0 0 18px;">${escapeHtml(grant.funder_name)}</p>` : ''}
      <table style="border-collapse: collapse; margin: 0 0 18px;">${rows}</table>
      ${grant.summary ? `<p style="font-size: 15px; line-height: 1.6; margin: 0 0 24px;">${escapeHtml(grant.summary)}</p>` : ''}
      <p style="margin: 0 0 16px;">${emailButton('Go to the application', applyUrl)}</p>
      <p style="font-size: 14px; margin: 0;"><a href="${pageUrl}" style="color: #2f6b45;">See the full details on GrantLink</a></p>
      <p style="color: #66756b; font-size: 13px; line-height: 1.6; margin: 18px 0 0;">Dates and rules can change, so check with the funder before you apply.</p>`,
    `You’re getting this one email because someone entered this address on <a href="${SITE}" style="color: #66756b;">grantlink.org</a>. We didn’t add you to a list. If it wasn’t you, you can ignore it.`
  )

  const text = [
    grant.title,
    grant.funder_name,
    '',
    ...facts.map(([label, value]) => `${label}: ${value}`),
    '',
    grant.summary,
    '',
    `Apply: ${applyUrl}`,
    `Full details: ${pageUrl}`,
    '',
    'Dates and rules can change, so check with the funder before you apply.',
    'You’re getting this one email because someone entered this address on grantlink.org. If it wasn’t you, you can ignore it.',
  ]
    .filter((line) => line != null)
    .join('\n')

  return { subject: `Grant: ${grant.title}`.replace(/\s+/g, ' ').slice(0, 150), html, text }
}
