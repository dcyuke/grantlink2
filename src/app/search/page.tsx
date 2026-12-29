import { Suspense } from 'react'
import { SearchBar } from '@/components/search/search-bar'
import { FilterPanel } from '@/components/search/filter-panel'
import { FilterMobile } from '@/components/search/filter-mobile'
import { ActiveFilters } from '@/components/search/active-filters'
import { SortSelect } from '@/components/search/sort-select'
import { SearchResultsWithFit } from '@/components/search/search-results-with-fit'
import { searchOpportunities } from '@/lib/data'
import { AlertSignup } from '@/components/alert-signup'
import { FUNDER_PRESETS } from '@/lib/constants'
import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Search Open Grants for Nonprofits',
  description:
    'Search and filter open grants, fellowships, prizes, and corporate giving programs for nonprofits. Free, and updated daily.',
  alternates: { canonical: '/search' },
}

interface SearchPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

function parseParam(val: string | string[] | undefined): string | undefined {
  return Array.isArray(val) ? val[0] : val
}

const SUGGESTIONS = [
  { label: 'Grants you can apply for any time', href: '/search?deadline=rolling' },
  { label: 'Grants from foundations and companies', href: `/search?funderTypes=${FUNDER_PRESETS[0].types.join(',')}` },
  { label: 'Everything due in the next 90 days', href: '/search?deadline=90days&sort=deadline_asc' },
]

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams

  const q = parseParam(params.q)
  const types = parseParam(params.types)?.split(',')
  const funderTypes = parseParam(params.funderTypes)?.split(',')
  const focusAreas = parseParam(params.focusAreas)?.split(',')
  const populations = parseParam(params.populations)?.split(',')
  const amountMin = parseParam(params.amountMin) ? Number(parseParam(params.amountMin)) : undefined
  const amountMax = parseParam(params.amountMax) ? Number(parseParam(params.amountMax)) : undefined
  const deadline = parseParam(params.deadline)
  const orgTypes = parseParam(params.orgTypes)?.split(',')
  const complexity = parseParam(params.complexity)?.split(',')
  const newThisWeek = parseParam(params.newThisWeek) === 'true'
  const geography = parseParam(params.geography)?.split(',')
  const sort = parseParam(params.sort) || 'relevance'
  const page = parseParam(params.page) ? Number(parseParam(params.page)) : 1

  const { opportunities, totalCount, pageSize } = await searchOpportunities({
    q,
    types,
    funderTypes,
    focusAreas,
    populations,
    amountMin,
    amountMax,
    deadline,
    orgTypes,
    complexity,
    newThisWeek: newThisWeek || undefined,
    geography,
    sort,
    page,
  })

  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="page pt-8 sm:pt-12">
      <h1 className="section-title mb-6">Find grants</h1>
      <Suspense fallback={null}>
        {/* The key resets the box when the search changes elsewhere, like removing a filter */}
        <SearchBar key={q} />
        <ActiveFilters />
      </Suspense>

      <div className="mt-8 gap-14 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <h2 className="sr-only">Filters</h2>
          <Suspense fallback={null}>
            <FilterPanel />
          </Suspense>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-lg font-medium" aria-live="polite">
              {totalCount.toLocaleString()} open {totalCount === 1 ? 'grant' : 'grants'}
            </p>
            <Suspense fallback={null}>
              <div className="flex w-full gap-3 sm:w-auto">
                <FilterMobile resultCount={totalCount} />
                <SortSelect />
              </div>
            </Suspense>
          </div>

          {opportunities.length > 0 ? (
            <SearchResultsWithFit opportunities={opportunities} />
          ) : (
            <div className="border-t border-border py-10">
              <h2 className="font-serif text-2xl font-semibold">Nothing matches that yet</h2>
              <p className="mt-2 text-[17px] text-muted-foreground">Try fewer filters or a broader word, or start here:</p>
              <ul className="mt-5 space-y-3">
                {SUGGESTIONS.map((suggestion) => (
                  <li key={suggestion.label}>
                    <Link href={suggestion.href} prefetch={false} className="text-link">{suggestion.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <Suspense fallback={null}>
              <Pagination currentPage={page} totalPages={totalPages} searchParams={params} />
            </Suspense>
          )}
        </div>
      </div>

      <div className="mt-20">
        <AlertSignup focusArea={focusAreas?.length === 1 ? focusAreas[0] : ''} />
      </div>
    </div>
  )
}

function Pagination({
  currentPage,
  totalPages,
  searchParams,
}: {
  currentPage: number
  totalPages: number
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const buildPageUrl = (page: number) => {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(searchParams)) {
      if (key !== 'page' && value) {
        params.set(key, Array.isArray(value) ? value[0] : value)
      }
    }
    if (page > 1) params.set('page', String(page))
    return `/search?${params.toString()}`
  }

  const pages: (number | '...')[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (currentPage > 3) pages.push('...')
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      pages.push(i)
    }
    if (currentPage < totalPages - 2) pages.push('...')
    pages.push(totalPages)
  }

  return (
    <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-1 sm:justify-start">
      {currentPage > 1 && (
        <Link
          href={buildPageUrl(currentPage - 1)}
          prefetch={false}
          className="rounded-lg border border-input px-4 py-2 text-[15px] font-medium transition-colors hover:bg-accent"
        >
          Previous
        </Link>
      )}
      {pages.map((p, i) =>
        p === '...' ? (
          <span key={`dots-${i}`} className="hidden px-2 text-muted-foreground sm:block">
            ...
          </span>
        ) : (
          <Link
            key={p}
            href={buildPageUrl(p)}
            prefetch={false}
            className={`hidden rounded-lg px-3.5 py-2 text-[15px] font-medium transition-colors sm:block ${
              p === currentPage
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {p}
          </Link>
        )
      )}
      {currentPage < totalPages && (
        <Link
          href={buildPageUrl(currentPage + 1)}
          prefetch={false}
          className="rounded-lg border border-input px-4 py-2 text-[15px] font-medium transition-colors hover:bg-accent"
        >
          Next
        </Link>
      )}
    </nav>
  )
}
