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

type DeadlineFields = {
  deadline_type: string
  deadline_date: string | null
  deadline_display: string | null
  open_date?: string | null
}

// Open-ended federal programs are listed with deadlines decades away
const PLACEHOLDER_DEADLINE_DAYS = 5 * 365

/** True if the grant is due on a real, fixed date. */
export function hasSetDeadline(opp: Pick<DeadlineFields, 'deadline_date'>): boolean {
  const days = daysUntil(opp.deadline_date)
  return days !== null && days <= PLACEHOLDER_DEADLINE_DAYS
}

/** "Jan 31, 2027" */
export function formatDate(date: string): string {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  })
}

/** The date applications open, if that is still to come. */
export function opensLater(opp: Pick<DeadlineFields, 'open_date'>): string | null {
  if (!opp.open_date) return null
  return opp.open_date.slice(0, 10) > new Date().toISOString().slice(0, 10) ? opp.open_date : null
}

/** When a grant is due, in words. */
export function deadlineLabel(opp: DeadlineFields): string {
  if (opp.deadline_date && hasSetDeadline(opp)) return formatDate(opp.deadline_date)
  if (opp.deadline_type === 'rolling' || opp.deadline_type === 'continuous') return 'Any time'
  if (opp.deadline_date) return 'No set deadline'
  const display = opp.deadline_display?.trim()
  return display && !/^(not specified|tbd)$/i.test(display) ? display : 'See funder\u2019s page'
}

/** Who a grant is from, in plain words: federal listings all come through one portal. */
export function funderLabel(opp: { funder_name: string | null; funder_slug: string | null }): string | null {
  return opp.funder_slug === 'grants-gov' ? 'US federal government' : opp.funder_name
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
