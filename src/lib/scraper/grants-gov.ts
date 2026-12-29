import { createAdminClient } from '@/lib/supabase/admin'
import { isMedicalResearchGrant } from '@/lib/relevance'
import { decodeEntities } from '@/lib/utils'
import { fetchGrantsGovDetails } from './grants-gov-details'
import crypto from 'crypto'

/**
 * Grants.gov API fetcher.
 * Uses the free, no-auth search2 endpoint to pull federal grant opportunities.
 * Docs: https://grants.gov/api/api-guide
 */

const GRANTS_GOV_API = 'https://api.grants.gov/v1/api/search2'

// More than any category holds, so useful listings aren't cut off
const ROWS_PER_CATEGORY = 1000
// Listings to fill in per run, to stay well inside the function time limit
const MAX_DETAIL_BACKFILL = 80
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
  docType: string
  alnist?: string[]
}

export async function fetchGrantsGov(): Promise<{
  fetched: number
  newOpportunities: number
  updatedOpportunities: number
  errors: string[]
}> {
  const supabase = createAdminClient()
  const results = {
    fetched: 0,
    newOpportunities: 0,
    updatedOpportunities: 0,
    errors: [] as string[],
  }

  // Ensure we have a "Grants.gov" funder record
  const funderId = await ensureGrantsGovFunder(supabase)
  if (!funderId) {
    results.errors.push('Failed to create/find Grants.gov funder record')
    return results
  }

  // Fetch focus area IDs for mapping
  const { data: focusAreas } = await supabase
    .from('focus_areas')
    .select('id, slug')

  const focusAreaMap = new Map<string, string>()
  for (const fa of focusAreas ?? []) {
    focusAreaMap.set(fa.slug, fa.id)
  }

  // Search for posted (open) opportunities in every category
  for (const [category, focusSlugs] of Object.entries(CATEGORY_TO_FOCUS_AREA)) {
    try {
      console.log(`[Grants.gov] Fetching category: ${category}`)

      const body = {
        keyword: '',
        oppNum: '',
        eligibilities: '12|13', // Nonprofits (501c3 and non-501c3)
        agencies: '',
        oppStatuses: 'posted',  // Only open opportunities
        aln: '',
        fundingCategories: category,
        rows: ROWS_PER_CATEGORY,
        startRecordNum: 0,
      }

      const response = await fetch(GRANTS_GOV_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      })

      if (!response.ok) {
        results.errors.push(`Grants.gov category ${category}: HTTP ${response.status}`)
        continue
      }

      const json = await response.json()
      const allHits: GrantsGovOpp[] = json?.data?.oppHits ?? []
      const hits = allHits.filter(
        (hit) => !isMedicalResearchGrant({ title: hit.title, agencyCode: hit.agencyCode, funderSlug: 'grants-gov' })
      )
      results.fetched += hits.length

      console.log(`[Grants.gov] Found ${hits.length} opportunities in category ${category} (${allHits.length - hits.length} medical research skipped)`)

      if (hits.length === 0) continue

      // Get the ones we already have, to check for duplicates
      const { data: existing, error: existingError } = await supabase
        .from('opportunities')
        .select('id, slug, title, source_hash, source_url')
        .eq('funder_id', funderId)
        .in('source_url', hits.map((hit) => sourceUrlFor(hit.id)))

      if (existingError) throw new Error(existingError.message)

      const existingArr = existing ?? []
      const existingBySourceUrl = new Map<string, (typeof existingArr)[number]>()
      for (const e of existingArr) {
        if (e.source_url) existingBySourceUrl.set(e.source_url, e)
      }

      for (const hit of hits) {
        try {
          const sourceUrl = sourceUrlFor(hit.id)
          const contentHash = crypto.createHash('md5')
            .update(JSON.stringify({ title: hit.title, closeDate: hit.closeDate, status: hit.oppStatus }))
            .digest('hex')

          // Check if we already have this one
          const existingOpp = existingBySourceUrl.get(sourceUrl)

          if (existingOpp) {
            // Update if changed
            if (existingOpp.source_hash !== contentHash) {
              const status = mapStatus(hit.oppStatus, hit.closeDate)
              await supabase
                .from('opportunities')
                .update({
                  status,
                  deadline_date: parseGrantsGovDate(hit.closeDate),
                  deadline_display: hit.closeDate || 'Not specified',
                  source_hash: contentHash,
                  updated_at: new Date().toISOString(),
                })
                .eq('id', existingOpp.id)
              results.updatedOpportunities++
            }
            continue
          }

          // Fetch detailed info for new opportunities
          const detail = await fetchGrantsGovDetails(hit.id)

          const deadlineDate = parseGrantsGovDate(hit.closeDate)
          const status = mapStatus(hit.oppStatus, hit.closeDate)

          // Map funding category to focus areas
          const focusAreaIds = focusSlugs
            .map(slug => focusAreaMap.get(slug))
            .filter((id): id is string => !!id)

          const title = decodeEntities(hit.title)

          // Build slug
          const slug = generateSlug('grants-gov', title)

          // Insert opportunity
          const { error: insertError } = await supabase
            .from('opportunities')
            .insert({
              slug,
              title,
              funder_id: funderId,
              opportunity_type: 'grant' as const,
              status,
              amount_exact: null,
              amount_display: 'Varies',
              eligible_org_types: ['501c3'],
              ...detail,
              deadline_type: deadlineDate ? 'fixed' : 'unknown',
              deadline_date: deadlineDate,
              deadline_display: hit.closeDate || 'Not specified',
              eligible_geography: ['US'],
              eligible_populations: [],
              geo_scope_display: 'United States',
              application_url: sourceUrl,
              application_complexity: 'moderate',
              source_url: sourceUrl,
              source_hash: contentHash,
              is_featured: false,
              is_verified: true,  // Official government data
            })

          if (insertError) {
            // Slug collision — skip silently
            if (insertError.code === '23505') continue
            results.errors.push(`Insert error for "${hit.title}": ${insertError.message}`)
            continue
          }

          results.newOpportunities++

          // Link focus areas
          if (focusAreaIds.length > 0) {
            const { data: newOpp } = await supabase
              .from('opportunities')
              .select('id')
              .eq('slug', slug)
              .single()

            if (newOpp) {
              await supabase
                .from('opportunity_focus_areas')
                .insert(
                  focusAreaIds.map(faId => ({
                    opportunity_id: newOpp.id,
                    focus_area_id: faId,
                  }))
                )
            }
          }

          console.log(`[Grants.gov] New: ${hit.title}`)
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err)
          results.errors.push(`Error processing "${hit.title}": ${msg}`)
        }
      }

      // Rate limiting — be respectful to the API
      await new Promise(resolve => setTimeout(resolve, 1000))

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      results.errors.push(`Category ${category}: ${msg}`)
    }
  }

  results.updatedOpportunities += await fillMissingDetails(supabase, funderId, results.errors)

  return results
}

function sourceUrlFor(opportunityId: string): string {
  return `https://www.grants.gov/search-results-detail/${opportunityId}`
}

/**
 * Load details for open listings that have none: those saved while the detail
 * request was broken, and any whose request failed on the day they were added.
 */
async function fillMissingDetails(
  supabase: ReturnType<typeof createAdminClient>,
  funderId: string,
  errors: string[]
): Promise<number> {
  const { data, error } = await supabase
    .from('opportunities')
    .select('id, title, source_url')
    .eq('funder_id', funderId)
    .is('description', null)
    .in('status', ['open', 'closing_soon', 'upcoming'])
    .order('created_at', { ascending: false })

  if (error) {
    errors.push(`Failed to fetch listings without details: ${error.message}`)
    return 0
  }

  const missing = data
    .filter((opp) => !isMedicalResearchGrant({ title: opp.title, funderSlug: 'grants-gov' }))
    .slice(0, MAX_DETAIL_BACKFILL)

  let filled = 0
  for (let i = 0; i < missing.length; i += DETAIL_BATCH_SIZE) {
    await Promise.all(
      missing.slice(i, i + DETAIL_BATCH_SIZE).map(async (opp) => {
        const opportunityId = opp.source_url?.match(/\/(\d+)$/)?.[1]
        const detail = opportunityId ? await fetchGrantsGovDetails(opportunityId) : null
        if (!detail) return

        const { error: updateError } = await supabase
          .from('opportunities')
          .update({ ...detail, updated_at: new Date().toISOString() })
          .eq('id', opp.id)

        if (updateError) errors.push(`Details for "${opp.title}": ${updateError.message}`)
        else filled++
      })
    )
  }

  console.log(`[Grants.gov] Filled in details for ${filled} of ${missing.length} listings`)
  return filled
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

  // Check if closing soon (within 14 days)
  if (closeDate) {
    const deadline = parseGrantsGovDate(closeDate)
    if (deadline) {
      const daysLeft = (new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      if (daysLeft <= 14 && daysLeft > 0) return 'closing_soon'
      if (daysLeft <= 0) return 'closed'
    }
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
