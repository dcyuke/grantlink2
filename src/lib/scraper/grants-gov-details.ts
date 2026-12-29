import { decodeEntities } from '@/lib/utils'

const FETCH_OPPORTUNITY_API = 'https://api.grants.gov/v1/api/fetchOpportunity'
const SUMMARY_LENGTH = 400

/** The parts of a fetchOpportunity response we use. Amounts arrive as text, "none" included. */
interface GrantsGovSynopsis {
  synopsisDesc?: string
  forecastDesc?: string
  applicantEligibilityDesc?: string
  awardCeiling?: string
  awardFloor?: string
  estimatedFunding?: string
  numberOfAwards?: string
  applicantTypes?: Array<{ id: string }>
  responseDateDesc?: string
}

export interface GrantsGovDetails {
  columns: GrantsGovDetailColumns
  /** What the agency wrote about the deadline, in words. */
  deadlineNote: string | null
}

/** Columns of `opportunities` that come from the detail response. Amounts are in cents. */
export interface GrantsGovDetailColumns {
  summary: string | null
  description: string | null
  eligibility_summary: string | null
  amount_min: number | null
  amount_max: number | null
  amount_display: string
  eligible_org_types: string[]
  num_awards: number | null
  total_pool: number | null
}

const APPLICANT_TYPE_TO_ORG_TYPE: Record<string, string> = {
  '00': 'government', // State governments
  '01': 'government', // County governments
  '02': 'government', // City or township governments
  '04': 'government', // Special district governments
  '05': 'government', // Independent school districts
  '07': 'tribal', // Tribal governments
  '08': 'government', // Public and Indian housing authorities
  '11': 'tribal', // Tribal organizations
  '12': '501c3', // Nonprofits with 501(c)(3) status
  '13': '501c3', // Nonprofits without 501(c)(3) status
  '21': 'individual', // Individuals
  '22': 'for_profit', // For-profits other than small businesses
  '23': 'for_profit', // Small businesses
  '99': '501c3', // Unrestricted
}

/** Load one listing's details. Returns null if Grants.gov has none or can't be reached. */
export async function fetchGrantsGovDetails(
  opportunityId: string
): Promise<GrantsGovDetails | null> {
  try {
    const response = await fetch(FETCH_OPPORTUNITY_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opportunityId: Number(opportunityId) }),
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) {
      console.error(`[Grants.gov] Details for ${opportunityId}: HTTP ${response.status}`)
      return null
    }

    const json = await response.json()
    const synopsis = json?.data?.synopsis ?? json?.data?.forecast
    if (!synopsis) return null
    return { columns: parseGrantsGovDetails(synopsis), deadlineNote: htmlToText(synopsis.responseDateDesc) }
  } catch (err) {
    console.error(`[Grants.gov] Details for ${opportunityId}:`, err)
    return null
  }
}

function parseGrantsGovDetails(synopsis: GrantsGovSynopsis): GrantsGovDetailColumns {
  const description = htmlToText(synopsis.synopsisDesc ?? synopsis.forecastDesc)
  const floor = parseAmount(synopsis.awardFloor)
  const ceiling = parseAmount(synopsis.awardCeiling)
  const totalPool = parseAmount(synopsis.estimatedFunding)
  const numAwards = Number(synopsis.numberOfAwards)

  const orgTypes = new Set(
    (synopsis.applicantTypes ?? []).map((t) => APPLICANT_TYPE_TO_ORG_TYPE[t.id]).filter(Boolean)
  )

  return {
    summary: description ? truncate(description.replace(/\s+/g, ' '), SUMMARY_LENGTH) : null,
    description,
    eligibility_summary: htmlToText(synopsis.applicantEligibilityDesc),
    amount_min: floor && floor * 100,
    amount_max: ceiling && ceiling * 100,
    amount_display: formatAmountDisplay(floor, ceiling),
    // The search only returns grants open to nonprofits. Sorted because the
    // API lists them in a different order each time.
    eligible_org_types: orgTypes.size > 0 ? [...orgTypes].sort() : ['501c3'],
    num_awards: Number.isInteger(numAwards) && numAwards > 0 ? numAwards : null,
    total_pool: totalPool && totalPool * 100,
  }
}

/** Agencies enter "none", 0 or 1 when there is no set amount. */
function parseAmount(value: string | undefined): number | null {
  const amount = Math.round(Number(value))
  return amount > 1 ? amount : null
}

function htmlToText(html: string | undefined): string | null {
  if (!html) return null
  const text = html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<li[^>]*>/gi, '\n\u2022 ')
    .replace(/<br\s*\/?>|<\/(?:p|div|h[1-6]|ul|ol|tr)>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
  return (
    decodeEntities(text)
      .replace(/[ \t\r]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim() || null
  )
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,;:.]+$/, '')}\u2026`
}

function formatAmountDisplay(floor: number | null, ceiling: number | null): string {
  if (floor && ceiling && floor < ceiling) return `$${formatNum(floor)} \u2013 $${formatNum(ceiling)}`
  if (ceiling) return `Up to $${formatNum(ceiling)}`
  if (floor) return `From $${formatNum(floor)}`
  return 'Varies'
}

function formatNum(n: number): string {
  const short = (value: number) => value.toFixed(1).replace(/\.0$/, '')
  if (n >= 999_950) return `${short(n / 1_000_000)}M`
  if (n >= 1_000) return `${short(n / 1_000)}K`
  return n.toLocaleString('en-US')
}
