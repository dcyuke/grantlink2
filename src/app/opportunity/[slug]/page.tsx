import { notFound } from 'next/navigation'
import Link from 'next/link'
import { AlertSignup } from '@/components/alert-signup'
import { Button } from '@/components/ui/button'
import { CopyLink } from '@/components/opportunity/copy-link'
import { EmailGrantForm } from '@/components/opportunity/email-grant'
import { FitAssessment } from '@/components/opportunity/fit-assessment'
import { GrantList } from '@/components/opportunity/grant-list'
import { generateGoogleCalendarUrl } from '@/lib/calendar'
import { ORG_TYPE_OPTIONS } from '@/lib/constants'
import { getOpportunityBySlug, searchOpportunities } from '@/lib/data'
import { safeJsonLd } from '@/lib/safe-json-ld'
import {
  cn, daysUntil, deadlineLabel, formatAmountRange, formatDate, funderLabel, hasSetDeadline, isOpenForApplications, opensLater,
} from '@/lib/utils'
import type { Metadata } from 'next'

// Cache this for a day instead of rendering it on every request. The daily
// scrape and admin approvals refresh it sooner (see lib/revalidate.ts).
export const revalidate = 86400

// Render each page on its first visit, then serve it from cache.
export async function generateStaticParams() {
  return []
}

interface PageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const opp = await getOpportunityBySlug(slug)
  if (!opp) return {}

  const description = opp.summary || `${opp.title} from ${opp.funder_name}`
  const url = `https://grantlink.org/opportunity/${slug}`

  return {
    title: opp.title,
    description,
    openGraph: {
      title: `${opp.title} | GrantLink`,
      description,
      url,
      type: 'article',
    },
    twitter: {
      card: 'summary',
      title: `${opp.title} | GrantLink`,
      description,
    },
    alternates: {
      canonical: url,
    },
  }
}

export default async function OpportunityPage({ params }: PageProps) {
  const { slug } = await params
  const opp = await getOpportunityBySlug(slug)
  if (!opp) notFound()

  const isOpen = isOpenForApplications(opp)
  const dated = hasSetDeadline(opp)
  const days = dated ? daysUntil(opp.deadline_date) : null
  const opens = opensLater(opp)
  const amount = formatAmountRange(opp.amount_min, opp.amount_max, opp.amount_exact, opp.amount_display)
  const pageUrl = `https://grantlink.org/opportunity/${slug}`

  // Federal summaries are the opening of the description: don't show both
  const summaryRepeatsDescription = !!(
    opp.summary &&
    opp.description?.replace(/\s+/g, ' ').startsWith(opp.summary.replace(/\u2026$/, ''))
  )

  const { opportunities: related } = await searchOpportunities({
    focusAreas: opp.focus_area_slugs.slice(0, 2),
  })
  const similar = related.filter((other) => other.id !== opp.id).slice(0, 3)

  const orgTypes = (opp.eligible_org_types ?? []).map(
    (type) => ORG_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? type
  )

  const source = opp.source_url && URL.canParse(opp.source_url) ? new URL(opp.source_url) : null

  const applyButton = opp.application_url && (
    <Button asChild size="lg" className="h-12 w-full text-base">
      <a href={opp.application_url} target="_blank" rel="noopener noreferrer">
        {opens ? 'See the funder\u2019s page' : 'Go to the application'}
      </a>
    </Button>
  )

  // JSON-LD structured data for search engines
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MonetaryGrant',
    name: opp.title,
    description: opp.summary || opp.description,
    url: pageUrl,
    funder: opp.funder_name
      ? {
          '@type': 'Organization',
          name: opp.funder_name,
        }
      : undefined,
    ...(opp.amount_max
      ? {
          amount: {
            '@type': 'MonetaryAmount',
            currency: 'USD',
            maxValue: opp.amount_max / 100,
            ...(opp.amount_min ? { minValue: opp.amount_min / 100 } : {}),
          },
        }
      : {}),
    ...(opp.deadline_date ? { applicationDeadline: opp.deadline_date } : {}),
  }

  return (
    <div className="page pt-8 sm:pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <Link href="/search" prefetch={false} className="text-link text-[15px]">All grants</Link>

      <header className="mt-5 max-w-3xl">
        <h1 className="text-balance font-serif text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl">
          {opp.title}
        </h1>
        {opp.funder_name && (
          <p className="mt-3 text-lg text-muted-foreground">
            {opp.funder_slug ? (
              <Link href={`/funder/${opp.funder_slug}`} prefetch={false} className="underline-offset-4 hover:text-foreground hover:underline">
                {funderLabel(opp)}
              </Link>
            ) : (
              opp.funder_name
            )}
          </p>
        )}
      </header>

      <div className="mt-8 grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <dl className="grid gap-x-8 gap-y-5 border-y border-border py-6 sm:grid-cols-3">
            <Fact label="Deadline">
              {deadlineLabel(opp)}
              {isOpen && (opens || days !== null) && (
                <span className={cn('block text-sm font-normal', !opens && days! <= 14 ? 'text-urgent' : 'text-muted-foreground')}>
                  {opens ? `Opens ${formatDate(opens)}` : days! <= 0 ? 'Due today' : days === 1 ? '1 day left' : `${days} days left`}
                </span>
              )}
            </Fact>
            <Fact label="Amount">{amount}</Fact>
            <Fact label="Where">{opp.geo_scope_display || 'See funder\u2019s page'}</Fact>
          </dl>

          {/* On phones the card with these is far below */}
          {isOpen && (
            <div className="mt-6 flex flex-col gap-3 lg:hidden">
              {applyButton}
              <Button asChild variant="outline" size="lg" className="h-12 w-full text-base">
                <a href="#email">Email me this grant</a>
              </Button>
            </div>
          )}

          <section className="prose-block mt-9">
            <h2>About this grant</h2>
            {opp.summary && !(summaryRepeatsDescription && opp.description) && <p>{opp.summary}</p>}
            {opp.description && <p className="whitespace-pre-line break-words">{opp.description}</p>}
            {!opp.summary && !opp.description && <p>Read the full details on the funder’s page.</p>}
          </section>

          {(orgTypes.length > 0 || opp.eligibility_summary) && (
            <section className="prose-block mt-9">
              <h2>Who can apply</h2>
              {opp.eligibility_summary && <p className="whitespace-pre-line break-words">{opp.eligibility_summary}</p>}
              {orgTypes.length > 0 && (
                <ul>
                  {orgTypes.map((label) => <li key={label}>{label}</li>)}
                </ul>
              )}
            </section>
          )}

          {(opp.num_awards || opp.requires_loi) && (
            <section className="prose-block mt-9">
              <h2>Good to know</h2>
              <ul>
                {opp.requires_loi && <li>You start with a short letter of inquiry, not a full application.</li>}
                {opp.num_awards && (
                  <li>The funder expects to make about {opp.num_awards.toLocaleString()} {opp.num_awards === 1 ? 'award' : 'awards'}.</li>
                )}
              </ul>
            </section>
          )}

          <p className="mt-9 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
            {source && (
              <>
                Source:{' '}
                <a href={source.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-foreground">
                  {source.hostname.replace(/^www\./, '')}
                </a>
                , last checked {formatDate(opp.updated_at)}.{' '}
              </>
            )}
            Dates and rules can change, so check with the funder before you apply.
          </p>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-6">
            {isOpen ? (
              <>
                {applyButton}
                <div id="email" className="mt-6 scroll-mt-20 border-t border-border pt-6">
                  <h2 className="font-medium">Save it for later</h2>
                  <p className="mb-4 mt-1 text-sm leading-relaxed text-muted-foreground">
                    We’ll email you the details and the link. One email, no mailing list.
                  </p>
                  <EmailGrantForm slug={slug} hasDeadline={dated} />
                </div>
                <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  {dated && (
                    <a
                      href={generateGoogleCalendarUrl({
                        title: `Grant deadline: ${opp.title}`,
                        description: `Details: ${pageUrl}`,
                        date: opp.deadline_date!,
                        url: opp.application_url ?? undefined,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                    >
                      Add to Google Calendar
                    </a>
                  )}
                  <CopyLink url={pageUrl} />
                </div>
              </>
            ) : (
              <>
                <p className="font-medium">This grant has closed</p>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">The deadline has passed or the funder took it down.</p>
                <Button asChild size="lg" className="w-full">
                  <Link href="/search" prefetch={false}>Find open grants</Link>
                </Button>
              </>
            )}
          </div>

          {isOpen && (
            <FitAssessment
              eligibleOrgTypes={opp.eligible_org_types}
              eligibleGeography={opp.eligible_geography}
              eligiblePopulations={opp.eligible_populations}
              amountMin={opp.amount_min}
              amountMax={opp.amount_max}
              applicationComplexity={opp.application_complexity}
            />
          )}
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-20">
          <h2 className="section-title mb-6">Similar grants</h2>
          <GrantList grants={similar} />
        </section>
      )}

      <div className="mt-20">
        <AlertSignup focusArea={opp.focus_area_slugs[0]} />
      </div>
    </div>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-medium leading-snug">{children}</dd>
    </div>
  )
}
