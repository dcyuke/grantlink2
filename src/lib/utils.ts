import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(cents: number | null | undefined): string {
  if (cents == null) return 'Amount varies'
  const dollars = cents / 100
  if (dollars >= 1_000_000) {
    const millions = dollars / 1_000_000
    return `$${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)}M`
  }
  if (dollars >= 1_000) {
    const thousands = dollars / 1_000
    return `$${thousands % 1 === 0 ? thousands.toFixed(0) : thousands.toFixed(1)}K`
  }
  return `$${dollars.toLocaleString()}`
}

export function formatAmountRange(
  min: number | null,
  max: number | null,
  exact: number | null,
  display: string | null
): string {
  if (display) return display
  if (exact != null) return formatCurrency(exact)
  if (min != null && max != null) return `${formatCurrency(min)} - ${formatCurrency(max)}`
  if (max != null) return `Up to ${formatCurrency(max)}`
  if (min != null) return `From ${formatCurrency(min)}`
  return 'Amount varies'
}

export function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null
  const deadline = new Date(dateStr)
  const now = new Date()
  const diffMs = deadline.getTime() - now.getTime()
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24))
}

export function getDeadlineUrgency(dateStr: string | null): 'urgent' | 'soon' | 'normal' | 'none' {
  const days = daysUntil(dateStr)
  if (days === null) return 'none'
  if (days < 0) return 'none'
  if (days <= 14) return 'urgent'
  if (days <= 45) return 'soon'
  return 'normal'
}

/**
 * Check if a date string is within the last 7 days.
 * Pre-computes the cutoff at module load to avoid calling Date.now() during render.
 */
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000
let _weekAgoCutoff = Date.now() - SEVEN_DAYS_MS

export function isWithinLastWeek(dateStr: string): boolean {
  // Refresh cutoff if it's stale (older than 1 hour) to stay accurate over long sessions
  const now = Date.now()
  if (now - _weekAgoCutoff > SEVEN_DAYS_MS + 3600000) {
    _weekAgoCutoff = now - SEVEN_DAYS_MS
  }
  return new Date(dateStr).getTime() > _weekAgoCutoff
}

/**
 * Determine if a grant opportunity is good for first-time applicants.
 * Criteria: simple complexity, smaller amounts, no LOI required, standard org types.
 */
export function isFirstTimeFriendly(opp: {
  application_complexity: string
  amount_max: number | null
  amount_exact: number | null
  requires_loi?: boolean
}): boolean {
  // Complex applications are not first-time friendly
  if (opp.application_complexity === 'complex') return false

  // Very large grants (over $100K) are typically not beginner-friendly
  const maxAmount = opp.amount_max ?? opp.amount_exact ?? null
  if (maxAmount !== null && maxAmount > 10000000) return false // $100K in cents

  // Requiring an LOI is extra work for first-timers
  if (opp.requires_loi) return false

  // Simple complexity is always first-time friendly
  if (opp.application_complexity === 'simple') return true

  // Moderate complexity with smaller amounts is also friendly
  if (opp.application_complexity === 'moderate') {
    if (maxAmount === null) return false
    return maxAmount <= 5000000 // $50K in cents
  }

  return false
}

/**
 * Escape user-provided strings before interpolating into HTML emails.
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

/**
 * True if a grant can still be applied for: not marked closed, and its
 * deadline (if it has a fixed one) hasn't passed.
 */
export function isOpenForApplications(opp: {
  status: string
  deadline_type: string
  deadline_date: string | null
}): boolean {
  if (opp.status === 'closed') return false
  if (opp.deadline_type === 'rolling' || opp.deadline_type === 'continuous') return true
  if (!opp.deadline_date) return true
  return opp.deadline_date.slice(0, 10) >= new Date().toISOString().slice(0, 10)
}

const HTML_ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  ndash: '\u2013', mdash: '\u2014', hellip: '\u2026', bull: '\u2022',
  lsquo: '\u2018', rsquo: '\u2019', ldquo: '\u201c', rdquo: '\u201d',
  uuml: '\u00fc', ouml: '\u00f6', auml: '\u00e4', eacute: '\u00e9',
  egrave: '\u00e8', aacute: '\u00e1', iacute: '\u00ed', oacute: '\u00f3',
  uacute: '\u00fa', ntilde: '\u00f1', ccedil: '\u00e7',
  sect: '\u00a7', para: '\u00b6', middot: '\u00b7', deg: '\u00b0', plusmn: '\u00b1',
  copy: '\u00a9', reg: '\u00ae', trade: '\u2122', times: '\u00d7', frac12: '\u00bd',
  frac14: '\u00bc', le: '\u2264', ge: '\u2265', cent: '\u00a2', pound: '\u00a3', euro: '\u20ac',
  ensp: ' ', emsp: ' ', thinsp: ' ', shy: '', zwnj: '', zwj: '', lrm: '', rlm: '',
}

/**
 * Turn HTML entities from source sites ("&ndash;", "&#8203;") into plain text.
 * The result is still untrusted text: render it as text, never as HTML.
 */
export function decodeEntities(text: string): string {
  return text
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (match, code: string) => {
      if (code[0] !== '#') return HTML_ENTITIES[code.toLowerCase()] ?? match
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match
    })
    .replace(/\u200b/g, '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/ {2,}/g, ' ')
    .trim()
}
