'use client'

import { useEffect, useState } from 'react'
import { GrantList } from '@/components/opportunity/grant-list'
import { calculateSearchFit } from '@/lib/fit-scoring'
import { getOrgProfile } from '@/lib/org-profile-storage'
import type { OpportunityListItem } from '@/types/opportunity'

/** Search results, each marked with how well it fits if the visitor has filled in an organization profile. */
export function SearchResultsWithFit({ opportunities }: { opportunities: OpportunityListItem[] }) {
  const [fitLabels, setFitLabels] = useState<Map<string, string>>()

  useEffect(() => {
    const profile = getOrgProfile()
    if (!profile) return
    // The profile lives in the browser, so this can only be worked out after the page loads
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFitLabels(
      new Map(
        opportunities.map((opp) => [
          opp.id,
          calculateSearchFit(profile, {
            eligibleOrgTypes: opp.eligible_org_types,
            eligibleGeography: opp.eligible_geography,
            eligiblePopulations: opp.eligible_populations,
            amountMin: opp.amount_min,
            amountMax: opp.amount_max,
            applicationComplexity: opp.application_complexity,
          }).label,
        ])
      )
    )
  }, [opportunities])

  return <GrantList grants={opportunities} fitLabels={fitLabels} />
}
