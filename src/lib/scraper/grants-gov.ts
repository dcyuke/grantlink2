import { createAdminClient } from '@/lib/supabase/admin'
import { isMedicalResearchGrant, isNotAnApplication } from '@/lib/relevance'
import { decodeEntities } from '@/lib/utils'
import { fetchGrantsGovDetails, type GrantsGovDetails } from './grants-gov-details'
import crypto from 'crypto'

/**
 * Grants.gov API fetcher.
 * Uses the free, no-auth search2 endpoint to pull federal grant opportunities.
 * Docs: https://grants.gov/api/api-guide
 */

const GRANTS_GOV_API = 'https://api.grants.gov/v1/api/search2'

// More than any category holds, so useful listings aren't cut off
const ROWS_PER_CATEGORY = 1000
const DETAIL_BATCH_SIZE = 5

// Grants.gov funding categories to fetch, and the focus areas they map to.
// A listing in several categories gets the focus areas of the first one here.
const CATEGORY_TO_FOCUS_AREA: Record<string, string[]> = {
  'ED': ['education'],               // Education
  'HL': ['health'],                  // Health
  'ENV': ['environment'],            // Environment
  'AR': ['arts-culture'],            // Arts
  'HU': ['arts-culture'],            // Humanities
  'HO': ['housing'],                 // Housing
  'FN': ['food-agriculture'],        // Food and Nutrition
  'AG': ['food-agriculture'],        // Agriculture
  'ISS': ['social-justice'],         // Income Security and Social Services
  'LJL': ['social-justice'],         // Law, Justice and Legal Services
  'ELT': ['workforce'],              // Employment, Labor and Training
  'CD': ['community-development'],   // Community Development
  'DPR': ['community-development'],  // Disaster Prevention and Relief
  'RD': ['economic-development'],    // Regional Development
  'BC': ['economic-development'],    // Business and Commerce
  'CP': ['civic-engagement'],        // Consumer Protection
  'NR': ['environment'],             // Natural Resources
  'EN': ['environment'],             // Energy
  'T': ['community-development'],    // Transportation
  'IS': ['technology'],              // Information and Statistics
  'ST': ['science-research'],        // Science and Technology
  'O': ['community-development'],    // Other
}

interface GrantsGovOpp {
  id: string
  number: string
  title: string
  agencyCode: string
  agencyName?: string
  openDate: string
  closeDate: string
  oppStatus: string
}

/** A listing we already have. */
interface ExistingRow {
  id: string
  status: string
  source_url: string | null
  source_hash: string | null
  description: string | null
}

export async function fetchGrantsGov(): Promise<{
  fetched: number
  newOpportunities: number
  updatedOpportunities: number
  closedOpportunities: number
  errors: string[]
}> {
  const supabase = createAdminClient()
  const results = {
    fetched: 0,
    newOpportunities: 0,
    updatedOpportunities: 0,
    closedOpportunities: 0,
    errors: [] as string[],
  }

  // Ensure we have a "Grants.gov" funder record
  const funderId = await ensureGrantsGovFunder(supabase)
  if (!funderId) {
    results.errors.push('Failed to create/find Grants.gov funder record')
    return results
  }

  const { hits, complete } = await searchAllCategories(results.errors)

  const { data: focusAreas } = await supabase.from('focus_areas').select('id, slug')
  let existing: ExistingRow[]
  try {
    existing = await loadExisting(supabase, funderId)
  } catch (err) {
    results.errors.push(`Loading current listings: ${err instanceof Error ? err.message : String(err)}`)
    return results
  }
  const focusAreaMap = new Map((focusAreas ?? []).map((area) => [area.slug as string, area.id as string]))
  const existingBySourceUrl = new Map(existing.map((row) => [row.source_url, row]))

  // Every listing is re-read each night, because agencies change dates,
  // amounts and rules after posting. Only real changes are written.
  const listings = [...hits.values()].filter(
    ({ hit }) => !isMedicalResearchGrant({ title: hit.title, agencyCode: hit.agencyCode, funderSlug: 'grants-gov' })
  )
  results.fetched = listings.length

  for (let i = 0; i < listings.length; i += DETAIL_BATCH_SIZE) {
    await Promise.all(
      listings.slice(i, i + DETAIL_BATCH_SIZE).map(async ({ hit, focusSlugs }) => {
        try {
          const current = existingBySourceUrl.get(sourceUrlFor(hit.id))
          const outcome = await saveListing(supabase, funderId, hit, current, focusSlugs.flatMap((s) => focusAreaMap.get(s) ?? []))
          if (outcome === 'new') results.newOpportunities++
          if (outcome === 'updated') results.updatedOpportunities++
        } catch (err) {
          results.errors.push(`"${hit.title}": ${err instanceof Error ? err.message : String(err)}`)
        }
      })
    )
  }

  // Close what Grants.gov no longer lists as open: withdrawn, archived or closed early
  if (complete) {
    const open = existing.filter((row) => row.status !== 'closed')
    const gone = open.filter((row) => !hits.has(row.source_url?.match(/\/(\d+)$/)?.[1] ?? ''))
    if (gone.length > open.length / 2) {
      results.errors.push(`Not closing ${gone.length} of ${open.length} listings missing from the search: too many to be real`)
    } else if (gone.length > 0) {
      const { error } = await supabase
        .from('opportunities')
        .update({ status: 'closed', updated_at: new Date().toISOString() })
        .in('id', gone.map((row) => row.id))
      if (error) results.errors.push(`Closing withdrawn listings: ${error.message}`)
      else results.closedOpportunities = gone.length
    }
  }

  return results
}

/** All our Grants.gov rows. Supabase returns at most 1,000 per request, so this pages through. */
async function loadExisting(
  supabase: ReturnType<typeof createAdminClient>,
  funderId: string
): Promise<ExistingRow[]> {
  const PAGE = 1000
  const rows: ExistingRow[] = []
  for (;;) {
    const { data, error } = await supabase
      .from('opportunities')
      .select('id, status, source_url, source_hash, description')
      .eq('funder_id', funderId)
      .order('id')
      .range(rows.length, rows.length + PAGE - 1)
    if (error) throw new Error(error.message)
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

/**
 * Every open listing nonprofits can apply for, keyed by Grants.gov id.
 * `complete` is false if any category failed or came back cut short.
 */
async function searchAllCategories(errors: string[]) {
  const hits = new Map<string, { hit: GrantsGovOpp; focusSlugs: string[] }>()
  let complete = true

  for (const [category, focusSlugs] of Object.entries(CATEGORY_TO_FOCUS_AREA)) {
    try {
      const response = await fetch(GRANTS_GOV_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          keyword: '',
          oppNum: '',
          eligibilities: '12|13', // Nonprofits (501c3 and non-501c3)
          agencies: '',
          oppStatuses: 'posted', // Only open opportunities
          aln: '',
          fundingCategories: category,
          rows: ROWS_PER_CATEGORY,
          startRecordNum: 0,
        }),
        signal: AbortSignal.timeout(30000),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)

      const data = (await response.json())?.data
      const found: GrantsGovOpp[] | undefined = data?.oppHits
      if (!found) throw new Error('unexpected response')
      if (found.length < (data.hitCount ?? 0)) complete = false

      for (const hit of found) {
        if (!hits.has(String(hit.id))) hits.set(String(hit.id), { hit, focusSlugs })
      }
    } catch (err) {
      complete = false
      errors.push(`Grants.gov category ${category}: ${err instanceof Error ? err.message : String(err)}`)
    }

    // Rate limiting — be respectful to the API
    await new Promise((resolve) => setTimeout(resolve, 500))
  }

  return { hits, complete }
}

async function saveListing(
  supabase: ReturnType<typeof createAdminClient>,
  funderId: string,
  hit: GrantsGovOpp,
  current: ExistingRow | undefined,
  focusAreaIds: string[]
): Promise<'new' | 'updated' | 'unchanged'> {
  const details = await fetchGrantsGovDetails(hit.id)
  // Without details we can't tell what changed: keep the fuller version we have
  if (!details && current?.description) return 'unchanged'

  const title = decodeEntities(hit.title)
  const sourceUrl = sourceUrlFor(hit.id)
  const content = {
    title,
    ...(details?.columns ?? { amount_display: 'Varies', eligible_org_types: ['501c3'] }),
    ...deadlineOf(hit.closeDate, details),
    application_url: sourceUrl,
    // Grants.gov doesn't say how much work an application takes
    application_complexity: 'unknown',
  }
  const status = isNotAnApplication({ title, description: details?.columns.description, deadlineNote: details?.deadlineNote })
    ? 'closed'
    : mapStatus(hit.oppStatus, hit.closeDate)
  const sourceHash = crypto.createHash('md5').update(JSON.stringify(content)).digest('hex')

  if (current) {
    // Dates move grants to closing soon and closed elsewhere: only a reopened
    // or newly ruled-out listing needs its status written here
    const statusChanged = (current.status === 'closed') !== (status === 'closed')
    if (current.source_hash === sourceHash && !statusChanged) return 'unchanged'

    const { error } = await supabase
      .from('opportunities')
      .update({ ...content, status, source_hash: sourceHash, updated_at: new Date().toISOString() })
      .eq('id', current.id)
    if (error) throw new Error(error.message)
    return 'updated'
  }

  const row = {
    ...content,
    funder_id: funderId,
    opportunity_type: 'grant',
    status,
    amount_exact: null,
    eligible_geography: ['US'],
    eligible_populations: [],
    geo_scope_display: 'United States',
    source_url: sourceUrl,
    source_hash: sourceHash,
    is_featured: false,
    is_verified: true, // Official government data
  }
  const slug = generateSlug('grants-gov', title)
  const insert = (slug: string) => supabase.from('opportunities').insert({ ...row, slug }).select('id').single()

  let { data: created, error } = await insert(slug)
  // Another listing has the same title, often last year's round of the same program
  if (error?.code === '23505') ({ data: created, error } = await insert(`${slug}-${hit.id}`))
  if (error || !created) throw new Error(error?.message ?? 'Insert returned nothing')

  if (focusAreaIds.length > 0) {
    const { error: linkError } = await supabase
      .from('opportunity_focus_areas')
      .insert(focusAreaIds.map((id) => ({ opportunity_id: created.id, focus_area_id: id })))
    if (linkError) throw new Error(`Focus areas: ${linkError.message}`)
  }
  return 'new'
}

/** Many agencies leave the close date empty and explain in words that applications are always open. */
function deadlineOf(closeDate: string, details: GrantsGovDetails | null) {
  const date = parseGrantsGovDate(closeDate)
  if (date) return { deadline_type: 'fixed', deadline_date: date, deadline_display: closeDate }

  const alwaysOpen = /\b(rolling|ongoing|continu\w+|no (application )?(submission )?deadlines?)\b/i.test(details?.deadlineNote ?? '')
  return {
    deadline_type: alwaysOpen ? 'rolling' : 'unknown',
    deadline_date: null,
    deadline_display: alwaysOpen ? 'Any time' : 'Not specified',
  }
}

function sourceUrlFor(opportunityId: string): string {
  return `https://www.grants.gov/search-results-detail/${opportunityId}`
}

/**
 * Ensure we have a funder record for Grants.gov.
 */
async function ensureGrantsGovFunder(supabase: ReturnType<typeof createAdminClient>): Promise<string | null> {
  // Check if it exists
  const { data: existing } = await supabase
    .from('funders')
    .select('id')
    .eq('slug', 'grants-gov')
    .single()

  if (existing) return existing.id

  // Create it
  const { data: created, error } = await supabase
    .from('funders')
    .insert({
      slug: 'grants-gov',
      name: 'Grants.gov (Federal)',
      funder_type: 'government_federal',
      description: 'The official U.S. government portal for federal grants. Grants.gov centralizes over 1,000 grant programs from 26 federal agencies.',
      website_url: 'https://www.grants.gov',
      headquarters: 'Washington, DC',
      country_code: 'US',
      is_verified: true,
      scrape_url: 'https://api.grants.gov/v1/api/search2',
      scrape_config: { type: 'api' },
    })
    .select('id')
    .single()

  if (error) {
    console.error('[Grants.gov] Failed to create funder:', error.message)
    return null
  }

  return created?.id ?? null
}

/**
 * Map Grants.gov status to our status enum.
 */
function mapStatus(oppStatus: string, closeDate: string): string {
  if (oppStatus === 'closed' || oppStatus === 'archived') return 'closed'
  if (oppStatus === 'forecasted') return 'upcoming'

  const deadline = parseGrantsGovDate(closeDate)
  if (deadline) {
    const today = new Date().toISOString().slice(0, 10)
    const daysLeft = (Date.parse(deadline) - Date.parse(today)) / 86_400_000
    if (daysLeft < 0) return 'closed' // Still open on the day itself
    if (daysLeft <= 14) return 'closing_soon'
  }

  return 'open'
}

/**
 * Parse Grants.gov date format (MM/DD/YYYY) to ISO date string.
 */
function parseGrantsGovDate(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null

  // Try MM/DD/YYYY format
  const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (match) {
    const [, month, day, year] = match
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }

  // Try ISO format
  try {
    const d = new Date(dateStr)
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
  } catch { /* ignore */ }

  return null
}

/**
 * Generate a URL-friendly slug.
 */
function generateSlug(prefix: string, title: string): string {
  const titleSlug = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 80)
    .replace(/-$/, '')

  return `${prefix}-${titleSlug}`
}
