import type { OpportunityListItem, OpportunityDetail, FocusArea, FunderDetail, FunderType } from '@/types/opportunity'
import { unstable_cache } from 'next/cache'
import { createPublicClient } from '@/lib/supabase/public'
import { isMedicalResearchGrant } from '@/lib/relevance'
import { daysUntil, decodeEntities, hasSetDeadline, isOpenForApplications } from '@/lib/utils'

// This module provides data access functions powered by Supabase.

export async function getFocusAreas(): Promise<FocusArea[]> {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('focus_areas')
    .select('id, slug, name, parent_id, icon, sort_order')
    .order('sort_order')

  if (error) {
    console.error('getFocusAreas error:', error)
    return []
  }
  return data ?? []
}

export async function getFunders(): Promise<FunderDetail[]> {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('funders')
    .select('id, slug, name, funder_type, description, website_url, logo_url, headquarters, country_code, total_giving, assets, ein, contact_email')
    .eq('is_verified', true)
    .order('name')

  if (error) {
    console.error('getFunders error:', error)
    return []
  }
  return data ?? []
}

export async function getFunderBySlug(slug: string): Promise<{
  funder: FunderDetail
  opportunities: OpportunityListItem[]
} | null> {
  const supabase = createPublicClient()

  const { data, error } = await supabase
    .from('funders')
    .select('id, slug, name, funder_type, description, website_url, logo_url, headquarters, country_code, total_giving, assets, ein, contact_email')
    .eq('slug', slug)
    .eq('is_verified', true)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const funder = data as FunderDetail
  const allOpps = await fetchAllOpportunityListItems()
  const opportunities = allOpps.filter((opp) => opp.funder_slug === slug && isListed(opp))

  return { funder, opportunities }
}

export async function getAllFunderSlugs(): Promise<string[]> {
  const supabase = createPublicClient()
  const { data, error } = await supabase
    .from('funders')
    .select('slug')
    .eq('is_verified', true)

  if (error) throw error
  return (data ?? []).map((f) => f.slug)
}

// Helper: fetch all opportunities with funder + focus area joins and map to OpportunityListItem.
// Cached for a day so search and funder pages don't reload and re-map every
// opportunity on each request. refreshPublicPages() clears it when data changes.
//
// Database errors are thrown, never turned into an empty result: pages are cached,
// so an empty result would keep being served. When a refresh throws, Next.js
// keeps serving the last good page instead.
const fetchAllOpportunityListItems = unstable_cache(
  fetchAllOpportunityListItemsUncached,
  ['all-opportunity-list-items'],
  { revalidate: 86400, tags: ['opportunities'] }
)

async function fetchAllOpportunityListItemsUncached(): Promise<OpportunityListItem[]> {
  const supabase = createPublicClient()

  const { data, error } = await supabase
    .from('opportunities')
    .select(`
      id, slug, title, summary, opportunity_type, status,
      amount_min, amount_max, amount_exact, amount_display,
      deadline_type, deadline_date, deadline_display, open_date,
      eligible_org_types, eligible_geography, eligible_populations,
      geo_scope_display, application_url, application_complexity,
      is_featured, is_verified, created_at,
      funders!inner ( name, slug, funder_type, logo_url ),
      opportunity_focus_areas ( focus_areas ( name, slug ) )
    `)
    .eq('is_verified', true)
    // Closed grants are most of the table, and Supabase returns 1,000 rows at most
    .neq('status', 'closed')

  if (error) throw error

  return (data ?? []).map((row: Record<string, unknown>) => {
    const funder = row.funders as Record<string, unknown> | null
    const ofas = (row.opportunity_focus_areas as Array<{ focus_areas: { name: string; slug: string } | null }>) ?? []

    return {
      id: row.id as string,
      slug: row.slug as string,
      title: decodeEntities(row.title as string),
      summary: row.summary as string | null,
      opportunity_type: row.opportunity_type as OpportunityListItem['opportunity_type'],
      status: row.status as OpportunityListItem['status'],
      amount_min: row.amount_min as number | null,
      amount_max: row.amount_max as number | null,
      amount_exact: row.amount_exact as number | null,
      amount_display: row.amount_display as string | null,
      deadline_type: row.deadline_type as OpportunityListItem['deadline_type'],
      deadline_date: row.deadline_date as string | null,
      deadline_display: row.deadline_display as string | null,
      open_date: row.open_date as string | null,
      eligible_org_types: row.eligible_org_types as string[] | null,
      eligible_geography: row.eligible_geography as string[] | null,
      eligible_populations: row.eligible_populations as string[] | null,
      geo_scope_display: row.geo_scope_display as string | null,
      application_url: row.application_url as string | null,
      application_complexity: row.application_complexity as OpportunityListItem['application_complexity'],
      is_featured: row.is_featured as boolean,
      is_verified: row.is_verified as boolean,
      funder_name: (funder?.name as string) ?? null,
      funder_slug: (funder?.slug as string) ?? null,
      funder_type: (funder?.funder_type as OpportunityListItem['funder_type']) ?? null,
      funder_logo_url: (funder?.logo_url as string) ?? null,
      created_at: row.created_at as string,
      focus_area_names: ofas.map((ofa) => ofa.focus_areas?.name).filter(Boolean) as string[],
      focus_area_slugs: ofas.map((ofa) => ofa.focus_areas?.slug).filter(Boolean) as string[],
    }
  })
}

/** Shown in search and lists: can still be applied for, and suits nonprofits. */
function isListed(opp: OpportunityListItem): boolean {
  return (
    isOpenForApplications(opp) &&
    !isMedicalResearchGrant({ title: opp.title, funderSlug: opp.funder_slug })
  )
}

/** Every grant shown on the site. Others keep their own page but aren't listed. */
export async function getOpenOpportunities(): Promise<OpportunityListItem[]> {
  const all = await fetchAllOpportunityListItems()
  return all.filter(isListed)
}

function isFederal(opp: OpportunityListItem): boolean {
  return opp.funder_type === 'government_federal'
}

/** Soonest first, then grants without a set date. */
function compareDeadlines(a: OpportunityListItem, b: OpportunityListItem): number {
  const key = (opp: OpportunityListItem) => (hasSetDeadline(opp) ? opp.deadline_date! : '9999')
  return key(a).localeCompare(key(b))
}

export interface SearchFilters {
  q?: string
  types?: string[]
  funderTypes?: string[]
  focusAreas?: string[]
  populations?: string[]
  amountMin?: number
  amountMax?: number
  deadline?: string
  orgTypes?: string[]
  complexity?: string[]
  newThisWeek?: boolean
  geography?: string[]
  sort?: string
  page?: number
  pageSize?: number
}

export async function searchOpportunities(filters: SearchFilters): Promise<{
  opportunities: OpportunityListItem[]
  totalCount: number
  page: number
  pageSize: number
}> {
  let results = await getOpenOpportunities()

  // Text search
  if (filters.q) {
    // Every word has to appear somewhere, in any order
    const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean)
    results = results.filter((opp) => {
      const text = [opp.title, opp.summary, opp.funder_name, opp.geo_scope_display, ...opp.focus_area_names]
        .join(' ')
        .toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }

  // Type filter
  if (filters.types?.length) {
    results = results.filter((opp) => filters.types!.includes(opp.opportunity_type))
  }

  // Funder type filter
  if (filters.funderTypes?.length) {
    results = results.filter((opp) => opp.funder_type && filters.funderTypes!.includes(opp.funder_type))
  }

  // Focus area filter
  if (filters.focusAreas?.length) {
    results = results.filter((opp) =>
      opp.focus_area_slugs.some((slug) => filters.focusAreas!.includes(slug))
    )
  }

  // Population filter
  if (filters.populations?.length) {
    results = results.filter((opp) =>
      opp.eligible_populations?.some((pop) => filters.populations!.includes(pop))
    )
  }

  // Amount filter
  if (filters.amountMin != null) {
    results = results.filter((opp) => {
      const max = opp.amount_max ?? opp.amount_exact ?? opp.amount_min
      return max != null && max >= filters.amountMin!
    })
  }
  if (filters.amountMax != null) {
    results = results.filter((opp) => {
      const min = opp.amount_min ?? opp.amount_exact ?? opp.amount_max
      return min != null && min <= filters.amountMax!
    })
  }

  // Deadline filter
  if (filters.deadline) {
    const now = new Date()
    if (filters.deadline === 'rolling') {
      results = results.filter((opp) => opp.deadline_type === 'rolling' || opp.deadline_type === 'continuous')
    } else if (filters.deadline === '30days') {
      const cutoff = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
      results = results.filter(
        (opp) => opp.deadline_date && new Date(opp.deadline_date) <= cutoff && new Date(opp.deadline_date) >= now
      )
    } else if (filters.deadline === '90days') {
      const cutoff = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000)
      results = results.filter(
        (opp) => opp.deadline_date && new Date(opp.deadline_date) <= cutoff && new Date(opp.deadline_date) >= now
      )
    } else if (filters.deadline === 'open') {
      results = results.filter((opp) => opp.status === 'open' || opp.status === 'closing_soon')
    }
  }

  // Org type filter
  if (filters.orgTypes?.length) {
    results = results.filter((opp) =>
      opp.eligible_org_types?.some((t) => filters.orgTypes!.includes(t))
    )
  }

  // Complexity filter
  if (filters.complexity?.length) {
    results = results.filter((opp) => filters.complexity!.includes(opp.application_complexity))
  }

  // New this week filter
  if (filters.newThisWeek) {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    results = results.filter((opp) => opp.created_at >= weekAgo)
  }

  // Geography filter: nationwide grants are open to every state
  if (filters.geography?.length) {
    results = results.filter((opp) => {
      const places = opp.eligible_geography ?? []
      return places.includes('US') || filters.geography!.some((geo) => places.includes(geo))
    })
  }

  // Sort
  const sort = filters.sort || 'relevance'
  if (sort === 'deadline_asc') {
    results.sort(compareDeadlines)
  } else if (sort === 'deadline_desc') {
    results.sort((a, b) => {
      if (!a.deadline_date) return 1
      if (!b.deadline_date) return -1
      return new Date(b.deadline_date).getTime() - new Date(a.deadline_date).getTime()
    })
  } else if (sort === 'amount_desc') {
    results.sort((a, b) => {
      const aMax = a.amount_max ?? a.amount_exact ?? a.amount_min ?? 0
      const bMax = b.amount_max ?? b.amount_exact ?? b.amount_min ?? 0
      return bMax - aMax
    })
  } else if (sort === 'amount_asc') {
    results.sort((a, b) => {
      const aMin = a.amount_min ?? a.amount_exact ?? a.amount_max ?? 0
      const bMin = b.amount_min ?? b.amount_exact ?? b.amount_max ?? 0
      return aMin - bMin
    })
  } else if (sort === 'newest') {
    results.sort((a, b) => b.created_at.localeCompare(a.created_at))
  } else {
    // Best for small nonprofits: foundation grants before federal ones, which
    // take far more work to win. Within each, the soonest deadline first.
    results.sort(
      (a, b) =>
        Number(isFederal(a)) - Number(isFederal(b)) || compareDeadlines(a, b) || a.title.localeCompare(b.title)
    )
  }

  const totalCount = results.length
  const page = filters.page || 1
  const pageSize = filters.pageSize || 12
  const start = (page - 1) * pageSize
  const paged = results.slice(start, start + pageSize)

  return { opportunities: paged, totalCount, page, pageSize }
}

export async function getOpportunityBySlug(slug: string): Promise<OpportunityDetail | null> {
  const supabase = createPublicClient()

  const { data, error } = await supabase
    .from('opportunities')
    .select(`
      *,
      funders ( * ),
      opportunity_focus_areas ( focus_areas ( name, slug ) )
    `)
    .eq('slug', slug)
    .eq('is_verified', true)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const funderData = data.funders as Record<string, unknown> | null
  const ofas = (data.opportunity_focus_areas as Array<{ focus_areas: { name: string; slug: string } | null }>) ?? []

  return {
    id: data.id,
    slug: data.slug,
    title: decodeEntities(data.title),
    summary: data.summary ?? null,
    description: data.description ?? null,
    opportunity_type: data.opportunity_type,
    status: data.status,
    amount_min: data.amount_min,
    amount_max: data.amount_max,
    amount_exact: data.amount_exact,
    amount_display: data.amount_display,
    deadline_type: data.deadline_type,
    deadline_date: data.deadline_date,
    deadline_display: data.deadline_display,
    eligible_org_types: data.eligible_org_types,
    eligible_geography: data.eligible_geography,
    eligible_populations: data.eligible_populations,
    eligibility_summary: data.eligibility_summary ?? null,
    geo_scope: data.eligible_geography,
    geo_scope_display: data.geo_scope_display,
    application_url: data.application_url,
    application_complexity: data.application_complexity,
    application_notes: data.application_notes ?? null,
    total_pool: data.total_pool ?? null,
    num_awards: data.num_awards ?? null,
    open_date: data.open_date ?? null,
    cycle_frequency: data.cycle_frequency ?? null,
    eligible_org_budget_min: data.eligible_org_budget_min ?? null,
    eligible_org_budget_max: data.eligible_org_budget_max ?? null,
    eligible_org_age_min: data.eligible_org_age_min ?? null,
    requires_loi: data.requires_loi ?? false,
    requires_fiscal_sponsor: data.requires_fiscal_sponsor ?? false,
    source_url: data.source_url ?? data.application_url,
    is_featured: data.is_featured,
    is_verified: data.is_verified,
    view_count: data.view_count ?? 0,
    created_at: data.created_at,
    updated_at: data.updated_at,
    funder_name: (funderData?.name as string) ?? null,
    funder_slug: (funderData?.slug as string) ?? null,
    funder_type: (funderData?.funder_type as FunderType) ?? null,
    funder_logo_url: (funderData?.logo_url as string) ?? null,
    focus_area_names: ofas.map((ofa) => ofa.focus_areas?.name).filter(Boolean) as string[],
    focus_area_slugs: ofas.map((ofa) => ofa.focus_areas?.slug).filter(Boolean) as string[],
    funder: funderData
      ? {
          id: funderData.id as string,
          slug: funderData.slug as string,
          name: funderData.name as string,
          funder_type: funderData.funder_type as FunderType,
          description: (funderData.description as string) ?? null,
          website_url: (funderData.website_url as string) ?? null,
          logo_url: (funderData.logo_url as string) ?? null,
          headquarters: (funderData.headquarters as string) ?? null,
          country_code: (funderData.country_code as string) ?? null,
          total_giving: (funderData.total_giving as number) ?? null,
          assets: (funderData.assets as number) ?? null,
          ein: (funderData.ein as string) ?? null,
          contact_email: (funderData.contact_email as string) ?? null,
        }
      : null,
  }
}

export interface HomepageData {
  opportunityCount: number
  /** Foundation and company grants, which suit small nonprofits best. */
  foundation: OpportunityListItem[]
  foundationCount: number
  closingSoon: OpportunityListItem[]
  recentlyAdded: OpportunityListItem[]
  /** Open grants per focus area slug. */
  focusAreaCounts: Record<string, number>
  lastChecked: string | null
}

const HOMEPAGE_LIST_SIZE = 5

export async function getHomepageData(): Promise<HomepageData> {
  const supabase = createPublicClient()
  const [open, lastUpdated] = await Promise.all([
    getOpenOpportunities(),
    supabase
      .from('opportunities')
      .select('updated_at')
      .eq('is_verified', true)
      .order('updated_at', { ascending: false })
      .limit(1),
  ])
  if (lastUpdated.error) throw lastUpdated.error

  const byDeadline = [...open].sort(compareDeadlines)
  const foundation = byDeadline.filter((opp) => !isFederal(opp))
  // One program can be posted several times under the same name, once per region
  const federal = byDeadline.filter(
    (opp, i) => isFederal(opp) && byDeadline.findIndex((other) => other.title === opp.title) === i
  )

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const focusAreaCounts: Record<string, number> = {}
  for (const slug of open.flatMap((opp) => opp.focus_area_slugs)) {
    focusAreaCounts[slug] = (focusAreaCounts[slug] ?? 0) + 1
  }

  // The first list already shows foundation grants, so the others don't repeat them
  const closingSoon = federal
    .filter((opp) => {
      const days = daysUntil(opp.deadline_date)
      return days !== null && days >= 0 && days <= 30
    })
    .slice(0, HOMEPAGE_LIST_SIZE)
  const recentlyAdded = federal
    .filter((opp) => opp.created_at >= weekAgo && !closingSoon.includes(opp))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, HOMEPAGE_LIST_SIZE)

  return {
    opportunityCount: open.length,
    // Not everyone is in Baltimore or Jacksonville, so local programs stay in search
    foundation: foundation.filter((opp) => opp.eligible_geography?.includes('US')).slice(0, HOMEPAGE_LIST_SIZE),
    foundationCount: foundation.length,
    closingSoon,
    recentlyAdded,
    focusAreaCounts,
    lastChecked: lastUpdated.data[0]?.updated_at ?? null,
  }
}
