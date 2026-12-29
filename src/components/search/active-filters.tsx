'use client'

import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import {
  OPPORTUNITY_TYPE_LABELS,
  FUNDER_TYPE_LABELS,
  FOCUS_AREAS,
  POPULATION_OPTIONS,
  ORG_TYPE_OPTIONS,
  AMOUNT_PRESETS,
  DEADLINE_OPTIONS,
  FUNDER_PRESETS,
  US_STATES,
} from '@/lib/constants'
import { formatAmountRange } from '@/lib/utils'

interface FilterPill {
  key: string
  paramKey: string
  label: string
}

export function ActiveFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const pills: FilterPill[] = []

  // Types
  const types = searchParams.get('types')?.split(',') || []
  types.forEach((t) => {
    const label = OPPORTUNITY_TYPE_LABELS[t as keyof typeof OPPORTUNITY_TYPE_LABELS]
    if (label) pills.push({ key: `type-${t}`, paramKey: 'types', label })
  })

  // Funder types
  const funderTypes = searchParams.get('funderTypes')
  if (funderTypes) {
    const label =
      FUNDER_PRESETS.find((preset) => preset.types.join(',') === funderTypes)?.label ??
      FUNDER_TYPE_LABELS[funderTypes as keyof typeof FUNDER_TYPE_LABELS] ??
      'Funder type'
    pills.push({ key: 'funder', paramKey: 'funderTypes', label })
  }

  // State
  const geography = searchParams.get('geography')
  if (geography) {
    const label = US_STATES.find((state) => state.value === geography)?.label ?? geography
    pills.push({ key: 'geography', paramKey: 'geography', label })
  }

  if (searchParams.get('newThisWeek') === 'true') {
    pills.push({ key: 'new', paramKey: 'newThisWeek', label: 'New this week' })
  }

  // Focus areas
  const focusAreas = searchParams.get('focusAreas')?.split(',') || []
  focusAreas.forEach((slug) => {
    const area = FOCUS_AREAS.find((f) => f.slug === slug)
    if (area) pills.push({ key: `fa-${slug}`, paramKey: 'focusAreas', label: area.name })
  })

  // Populations
  const populations = searchParams.get('populations')?.split(',') || []
  populations.forEach((p) => {
    const pop = POPULATION_OPTIONS.find((o) => o.value === p)
    if (pop) pills.push({ key: `pop-${p}`, paramKey: 'populations', label: pop.label })
  })

  // Org types
  const orgTypes = searchParams.get('orgTypes')?.split(',') || []
  orgTypes.forEach((t) => {
    const org = ORG_TYPE_OPTIONS.find((o) => o.value === t)
    if (org) pills.push({ key: `org-${t}`, paramKey: 'orgTypes', label: org.label })
  })

  // Amount
  const amountMin = searchParams.get('amountMin')
  const amountMax = searchParams.get('amountMax')
  if (amountMin || amountMax) {
    const preset = AMOUNT_PRESETS.find(
      (p) => String(p.min ?? '') === (amountMin ?? '') && String(p.max ?? '') === (amountMax ?? '')
    )
    pills.push({
      key: 'amount',
      paramKey: 'amount',
      label: preset?.label ??
        formatAmountRange(amountMin ? Number(amountMin) : null, amountMax ? Number(amountMax) : null, null, null),
    })
  }

  // Deadline
  const deadline = searchParams.get('deadline')
  if (deadline) {
    const label = DEADLINE_OPTIONS.find((option) => option.value === deadline)?.label ?? deadline
    pills.push({ key: 'deadline', paramKey: 'deadline', label })
  }

  // Query
  const q = searchParams.get('q')
  if (q) {
    pills.push({ key: 'q', paramKey: 'q', label: `"${q}"` })
  }

  if (pills.length === 0) return null

  const removePill = (pill: FilterPill) => {
    const params = new URLSearchParams(searchParams.toString())

    if (pill.paramKey === 'amount') {
      params.delete('amountMin')
      params.delete('amountMax')
    } else if (['types', 'focusAreas', 'populations', 'orgTypes'].includes(pill.paramKey)) {
      const current = params.get(pill.paramKey)?.split(',') || []
      const value = pill.key.split('-').slice(1).join('-')
      const next = current.filter((v) => v !== value)
      if (next.length > 0) {
        params.set(pill.paramKey, next.join(','))
      } else {
        params.delete(pill.paramKey)
      }
    } else {
      params.delete(pill.paramKey)
    }

    params.delete('page')
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-4">
      {pills.map((pill) => (
        <button
          key={pill.key}
          type="button"
          onClick={() => removePill(pill)}
          aria-label={`Remove filter: ${pill.label}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
        >
          {pill.label}
          <X aria-hidden className="h-3.5 w-3.5" />
        </button>
      ))}
      <button type="button" onClick={() => router.push(pathname)} className="text-link px-2 text-sm">
        Clear all
      </button>
    </div>
  )
}
