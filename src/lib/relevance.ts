/**
 * Medical research grants (NIH, AHRQ and similar) make up most of the open
 * federal listings, but go to universities and research hospitals, not the
 * small nonprofits GrantLink is for. They are left out of search and emails.
 */

const MEDICAL_RESEARCH_AGENCIES = ['HHS-NIH', 'HHS-AHRQ']

// Listings saved before this rule have no agency stored, so titles are checked
// too: "Clinical Trial", agency names, and federal health research activity
// codes such as (R01), (K08) or (UG3). Checked against all 196 open federal
// listings on 2026-12-29: it caught every NIH and AHRQ one.
const MEDICAL_RESEARCH_TITLE =
  /\bClinical Trials?\b|\bNIH\b|\bAHRQ\b|\bKirschstein\b|\bMSTP\b|\b(?:R|K|F|P|U)\d{2}\b|\bU[GHM]\d\b|\bParent T\d{2}\b/

export function isMedicalResearchGrant(grant: {
  title: string
  funderSlug?: string | null
  agencyCode?: string | null
}): boolean {
  if (grant.funderSlug !== 'grants-gov') return false
  if (MEDICAL_RESEARCH_AGENCIES.some((prefix) => grant.agencyCode?.startsWith(prefix))) return true
  return MEDICAL_RESEARCH_TITLE.test(grant.title)
}

/**
 * Some Grants.gov entries aren't something a new applicant can apply for:
 * requests for information, notices that an award is already decided, and
 * renewals for existing grantees. They are closed so they never get listed.
 */
export function isNotAnApplication(listing: {
  title: string
  description?: string | null
  deadlineNote?: string | null
}): boolean {
  return (
    /\bRFI\b|\brequest for information\b|\bnotice of intent\b|\bexisting (award|grant) recipients\b|\bsole source\b/i.test(listing.title) ||
    /^this is a (notice of intent|request for information)\b/i.test(listing.description ?? '') ||
    /\bnot a request for applications\b|\bawarded to\b/i.test(listing.deadlineNote ?? '')
  )
}
