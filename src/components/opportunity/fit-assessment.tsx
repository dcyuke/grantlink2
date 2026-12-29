'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { ORG_TYPE_OPTIONS, POPULATION_OPTIONS } from '@/lib/constants'
import { calculateFit } from '@/lib/fit-scoring'
import type { OrgProfile, FitResult, OpportunityFitData } from '@/lib/fit-scoring'
import { getOrgProfile, saveOrgProfile } from '@/lib/org-profile-storage'

type FitAssessmentProps = OpportunityFitData

export function FitAssessment(props: FitAssessmentProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [result, setResult] = useState<FitResult | null>(null)
  const [profile, setProfile] = useState<OrgProfile>(() => {
    const saved = getOrgProfile()
    return saved ?? {
      orgType: '',
      geography: '',
      populations: [],
      budget: '',
      missionAlignment: '',
    }
  })

  const handleAssess = () => {
    const fitResult = calculateFit(profile, props)
    setResult(fitResult)
    // Save profile to localStorage so it carries to the search page
    saveOrgProfile(profile)
  }

  const togglePopulation = (value: string) => {
    setProfile((prev) => ({
      ...prev,
      populations: prev.populations.includes(value)
        ? prev.populations.filter((p) => p !== value)
        : [...prev.populations, value],
    }))
    setResult(null)
  }

  return (
    <div className="rounded-2xl border border-border bg-card">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-6 py-5"
      >
        <span className="font-medium">Is it a good fit for us?</span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-muted-foreground transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div className="border-t border-border px-6 py-5">
          <p className="mb-4 text-sm text-muted-foreground">
            Tell us about your organization and we&apos;ll evaluate how well you match this
            opportunity&apos;s requirements.
          </p>

          <div className="space-y-4">
            {/* Org type */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Organization Type
              </label>
              <select
                value={profile.orgType}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, orgType: e.target.value }))
                  setResult(null)
                }}
                className="field"
              >
                <option value="">Select...</option>
                {ORG_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Geography */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Where are you based? (e.g., US, US-CA, Global)
              </label>
              <input
                type="text"
                value={profile.geography}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, geography: e.target.value }))
                  setResult(null)
                }}
                placeholder="e.g., US, US-NY, Global"
                className="field"
              />
            </div>

            {/* Populations served */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Populations Your Organization Serves
              </label>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                {POPULATION_OPTIONS.map((pop) => (
                  <label
                    key={pop.value}
                    className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-xs hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={profile.populations.includes(pop.value)}
                      onCheckedChange={() => togglePopulation(pop.value)}
                    />
                    <span className="text-muted-foreground">{pop.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Mission alignment */}
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Why do you think you&apos;re a good fit?
              </label>
              <textarea
                value={profile.missionAlignment}
                onChange={(e) => {
                  setProfile((p) => ({ ...p, missionAlignment: e.target.value }))
                  setResult(null)
                }}
                rows={3}
                placeholder="Briefly describe your organization's mission and how it aligns with this opportunity..."
                className="field h-auto resize-none py-2.5"
              />
            </div>

            <Button onClick={handleAssess} className="w-full">
              Check our fit
            </Button>
          </div>

          {/* Results */}
          {result && (
            <div className="mt-4 rounded-lg border border-border bg-card p-4">
              {/* Score */}
              <div className="mb-3 flex items-center gap-3">
                <div
                  className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold',
                    result.score >= 80
                      ? 'bg-emerald-100 text-emerald-700'
                      : result.score >= 60
                        ? 'bg-amber-50 text-amber-600'
                        : 'bg-rose-500/10 text-rose-600'
                  )}
                >
                  {result.score}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {result.score >= 80
                      ? 'Strong Fit'
                      : result.score >= 60
                        ? 'Moderate Fit'
                        : result.score >= 40
                          ? 'Partial Fit'
                          : 'Low Fit'}
                  </p>
                  <p className="text-xs text-muted-foreground">{result.summary}</p>
                </div>
              </div>

              {/* Criteria breakdown */}
              <div className="space-y-2">
                {result.matches.map((m, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    {m.status === 'match' && (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    )}
                    {m.status === 'partial' && (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                    )}
                    {m.status === 'mismatch' && (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    )}
                    {m.status === 'unknown' && (
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="text-muted-foreground">{m.label}</span>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-xs text-muted-foreground">
                This is a preliminary assessment. Always review the full eligibility criteria
                before applying.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
