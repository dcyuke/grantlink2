import crypto from 'crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { decodeEntities, formatDate } from '@/lib/utils'
import { CURATED_GRANTS, RETIRED_SLUGS, type CuratedGrant } from './curated-grants'

type Admin = ReturnType<typeof createAdminClient>

const CLOSING_SOON_DAYS = 14

/**
 * Publish the hand-checked grants in curated-grants.ts, and take down the ones
 * whose funder's page no longer says what we list. Only writes what changed.
 */
export async function syncCuratedGrants(): Promise<{
  listed: number
  newOpportunities: number
  updatedOpportunities: number
  retired: number
  needsRecheck: string[]
  errors: string[]
}> {
  const supabase = createAdminClient()
  const results = {
    listed: 0,
    newOpportunities: 0,
    updatedOpportunities: 0,
    retired: 0,
    needsRecheck: [] as string[],
    errors: [] as string[],
  }

  const { data: retired, error: retireError } = await supabase
    .from('opportunities')
    .update({ status: 'closed', is_verified: false, updated_at: new Date().toISOString() })
    .in('slug', RETIRED_SLUGS)
    .eq('is_verified', true)
    .select('id')
  if (retireError) results.errors.push(`Retiring old listings: ${retireError.message}`)
  results.retired = retired?.length ?? 0

  const [focusAreas, existing, pages] = await Promise.all([
    supabase.from('focus_areas').select('id, slug'),
    supabase
      .from('opportunities')
      .select('id, slug, status, is_verified, source_hash')
      .in('slug', CURATED_GRANTS.map((grant) => grant.slug)),
    Promise.all(CURATED_GRANTS.map(checkFunderPage)),
  ])
  const loadError = focusAreas.error ?? existing.error
  if (loadError) {
    results.errors.push(`Loading current listings: ${loadError.message}`)
    return results
  }
  const focusAreaIds = new Map(focusAreas.data!.map((area) => [area.slug, area.id]))
  const existingBySlug = new Map(existing.data!.map((row) => [row.slug, row]))

  for (const [i, grant] of CURATED_GRANTS.entries()) {
    try {
      const page = pages[i]
      if (page === 'changed') results.needsRecheck.push(`${grant.title}: ${grant.sourceUrl}`)

      const timing = timingOf(grant)
      const status = page === 'changed' ? 'closed' : timing.status
      if (status !== 'closed') results.listed++

      const sourceHash = crypto
        .createHash('md5')
        .update(JSON.stringify([grant, timing.deadline_date]))
        .digest('hex')

      const current = existingBySlug.get(grant.slug)
      if (current && current.source_hash === sourceHash && current.is_verified && current.status === status) {
        continue
      }

      const row = {
        slug: grant.slug,
        title: grant.title,
        funder_id: await ensureFunder(supabase, grant.funder),
        opportunity_type: grant.type,
        summary: grant.summary,
        description: grant.description,
        eligibility_summary: grant.eligibility,
        amount_min: grant.amount.min != null ? grant.amount.min * 100 : null,
        amount_max: grant.amount.max != null ? grant.amount.max * 100 : null,
        amount_exact: null,
        amount_display: grant.amount.display,
        ...timing,
        status,
        open_date: grant.opens ?? null,
        eligible_org_types: grant.orgTypes,
        eligible_geography: grant.geography,
        eligible_populations: [],
        geo_scope_display: grant.where,
        application_url: grant.applyUrl,
        application_complexity: 'unknown',
        requires_loi: grant.requiresLoi ?? false,
        requires_fiscal_sponsor: grant.fiscalSponsorOk ?? false,
        source_url: grant.sourceUrl,
        source_hash: sourceHash,
        is_verified: true,
        updated_at: new Date().toISOString(),
      }

      const saved = current
        ? await supabase.from('opportunities').update(row).eq('id', current.id).select('id').single()
        : await supabase.from('opportunities').insert(row).select('id').single()
      if (saved.error) throw new Error(saved.error.message)

      if (current?.source_hash !== sourceHash) {
        await saveFocusAreas(supabase, saved.data.id, grant.focusAreas.flatMap((slug) => focusAreaIds.get(slug) ?? []))
      }
      if (current) results.updatedOpportunities++
      else results.newOpportunities++
    } catch (err) {
      results.errors.push(`${grant.title}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  if (results.needsRecheck.length > 0) {
    console.warn('[Curated] Funder page changed, taken off the site until rechecked:', results.needsRecheck)
  }
  return results
}

/** Status and deadline as of today: the next date still to come, or closed if none is left. */
export function timingOf(grant: CuratedGrant, now = new Date()) {
  const today = now.toISOString().slice(0, 10)
  const notOpenYet = grant.opens != null && grant.opens > today

  if (grant.deadlines === 'rolling') {
    return {
      status: notOpenYet ? 'upcoming' : 'open',
      deadline_type: 'rolling', deadline_date: null, deadline_display: 'Any time',
    }
  }
  if (grant.deadlineNote) {
    return {
      status: today <= grant.deadlineNote.until ? 'upcoming' : 'closed',
      deadline_type: 'unknown', deadline_date: null, deadline_display: grant.deadlineNote.text,
    }
  }

  const next = grant.deadlines.find((date) => date >= today)
  const date = next ?? grant.deadlines.at(-1)!
  const daysLeft = (Date.parse(date) - Date.parse(today)) / 86_400_000
  const status = !next ? 'closed' : notOpenYet ? 'upcoming' : daysLeft <= CLOSING_SOON_DAYS ? 'closing_soon' : 'open'
  return { status, deadline_type: 'fixed', deadline_date: date, deadline_display: formatDate(date) }
}

/**
 * 'changed' only when the funder's page loaded normally and the phrase is gone,
 * or the page itself no longer exists. If the site is down or blocks us we
 * can't tell, so the grant stays as it is.
 */
async function checkFunderPage(grant: CuratedGrant): Promise<'confirmed' | 'changed' | 'unknown'> {
  try {
    const response = await fetch(grant.sourceUrl, {
      headers: { 'User-Agent': 'GrantLink/1.0 (grant-link-checker)', Accept: 'text/html' },
      signal: AbortSignal.timeout(20000),
    })
    if (response.status === 404 || response.status === 410) return 'changed'
    if (!response.ok) return 'unknown'

    const text = plainText(await response.text())
    if (text.includes(normalize(grant.confirm))) return 'confirmed'
    // A bot check or an empty shell won't mention grants at all
    return text.length > 1500 && text.includes('grant') ? 'changed' : 'unknown'
  } catch {
    return 'unknown'
  }
}

function plainText(html: string): string {
  return normalize(
    decodeEntities(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' '))
  )
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim()
}

async function ensureFunder(supabase: Admin, funder: CuratedGrant['funder']): Promise<string> {
  const { data: found, error } = await supabase.from('funders').select('id').eq('slug', funder.slug).maybeSingle()
  if (error) throw new Error(error.message)
  if (found) return found.id

  const { data: created, error: insertError } = await supabase
    .from('funders')
    .insert({
      slug: funder.slug,
      name: funder.name,
      funder_type: funder.type,
      description: funder.description,
      website_url: funder.website,
      headquarters: funder.headquarters,
      country_code: 'US',
      is_verified: true,
    })
    .select('id')
    .single()
  if (insertError) throw new Error(insertError.message)
  return created.id
}

async function saveFocusAreas(supabase: Admin, opportunityId: string, focusAreaIds: string[]) {
  const { error: deleteError } = await supabase
    .from('opportunity_focus_areas')
    .delete()
    .eq('opportunity_id', opportunityId)
  if (deleteError) throw new Error(deleteError.message)

  const { error } = await supabase
    .from('opportunity_focus_areas')
    .insert(focusAreaIds.map((id) => ({ opportunity_id: opportunityId, focus_area_id: id })))
  if (error) throw new Error(error.message)
}
