'use client'

import { useId, useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Checkbox } from '@/components/ui/checkbox'
import { AMOUNT_PRESETS, DEADLINE_OPTIONS, FOCUS_AREAS, FUNDER_PRESETS, ORG_TYPE_OPTIONS, US_STATES } from '@/lib/constants'

const AREAS_SHOWN = 8

export function FilterPanel() {
  const id = useId()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const setParams = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    params.delete('page')
    router.push(`${pathname}?${params.toString()}`, { scroll: false })
  }

  const areas = searchParams.get('focusAreas')?.split(',') ?? []
  const [showAllAreas, setShowAllAreas] = useState(() =>
    FOCUS_AREAS.slice(AREAS_SHOWN).some((area) => areas.includes(area.slug))
  )
  const amount = `${searchParams.get('amountMin') ?? ''}-${searchParams.get('amountMax') ?? ''}`

  return (
    <div className="space-y-6">
      <SelectFilter
        id={`${id}-funder`}
        label="Funder"
        value={searchParams.get('funderTypes') ?? ''}
        onChange={(value) => setParams({ funderTypes: value })}
        options={FUNDER_PRESETS.map((preset) => ({ value: preset.types.join(','), label: preset.label }))}
        any="Any funder"
      />
      <SelectFilter
        id={`${id}-deadline`}
        label="Deadline"
        value={searchParams.get('deadline') ?? ''}
        onChange={(value) => setParams({ deadline: value })}
        options={DEADLINE_OPTIONS}
        any="Any deadline"
      />
      <SelectFilter
        id={`${id}-amount`}
        label="Grant size"
        value={amount === '-' ? '' : amount}
        onChange={(value) => {
          const [min, max] = value.split('-')
          setParams({ amountMin: min || null, amountMax: max || null })
        }}
        options={AMOUNT_PRESETS.map((preset) => ({ value: `${preset.min}-${preset.max ?? ''}`, label: preset.label }))}
        any="Any size"
      />
      <SelectFilter
        id={`${id}-state`}
        label="Where you work"
        value={searchParams.get('geography') ?? ''}
        onChange={(value) => setParams({ geography: value })}
        options={US_STATES}
        any="Any state"
      />
      <SelectFilter
        id={`${id}-org`}
        label="Who’s applying"
        value={searchParams.get('orgTypes') ?? ''}
        onChange={(value) => setParams({ orgTypes: value })}
        options={ORG_TYPE_OPTIONS}
        any="Any organization"
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">Cause</legend>
        <div className="space-y-0.5">
          {(showAllAreas ? FOCUS_AREAS : FOCUS_AREAS.slice(0, AREAS_SHOWN)).map((area) => (
            <label key={area.slug} className="flex cursor-pointer items-center gap-3 py-1.5 text-[15px]">
              <Checkbox
                checked={areas.includes(area.slug)}
                onCheckedChange={(checked) =>
                  setParams({
                    focusAreas: (checked ? [...areas, area.slug] : areas.filter((slug) => slug !== area.slug)).join(','),
                  })
                }
              />
              {area.name}
            </label>
          ))}
        </div>
        {!showAllAreas && (
          <button type="button" onClick={() => setShowAllAreas(true)} className="text-link mt-2 text-sm">
            Show all causes
          </button>
        )}
      </fieldset>
    </div>
  )
}

interface SelectFilterProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  /** What the "no filter" choice is called. */
  any: string
}

function SelectFilter({ id, label, value, onChange, options, any }: SelectFilterProps) {
  // A link from elsewhere can set a value this menu doesn't offer
  const known = value === '' || options.some((option) => option.value === value)

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="field">
        <option value="">{any}</option>
        {!known && <option value={value}>Custom</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  )
}
