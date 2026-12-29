import { notFound } from 'next/navigation'
import Link from 'next/link'
import { GrantList } from '@/components/opportunity/grant-list'
import { AlertSignup } from '@/components/alert-signup'
import { searchOpportunities } from '@/lib/data'
import { OPPORTUNITY_TYPE_LABELS, FOCUS_AREAS } from '@/lib/constants'
import { safeJsonLd } from '@/lib/safe-json-ld'
import type { Metadata } from 'next'
import type { OpportunityType } from '@/types/opportunity'

// Cache this for a day instead of rendering it on every request. The daily
// scrape and admin approvals refresh it sooner (see lib/revalidate.ts).
export const revalidate = 86400

// Render each page on its first visit, then serve it from cache.
export async function generateStaticParams() {
  return []
}

interface PageProps {
  params: Promise<{ type: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { type } = await params
  const label = OPPORTUNITY_TYPE_LABELS[type as OpportunityType]
  if (!label) return {}

  const title = `${label} Opportunities`
  const description = `Browse ${label.toLowerCase()} opportunities on GrantLink. Find open funding from foundations, corporations, and government agencies.`
  const url = `https://grantlink.org/grants-by-type/${type}`

  return {
    title,
    description,
    openGraph: {
      title: `${title} | GrantLink`,
      description,
      url,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: `${title} | GrantLink`,
      description,
    },
    alternates: {
      canonical: url,
    },
  }
}

export default async function GrantsByTypePage({ params }: PageProps) {
  const { type } = await params
  const label = OPPORTUNITY_TYPE_LABELS[type as OpportunityType]
  if (!label) notFound()

  const { opportunities, totalCount } = await searchOpportunities({
    types: [type],
    page: 1,
  })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${label} Opportunities`,
    description: `${label} funding opportunities on GrantLink`,
    url: `https://grantlink.org/grants-by-type/${type}`,
  }

  return (
    <div className="page pt-8 sm:pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <h1 className="section-title sm:text-5xl">{label} Opportunities</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        {totalCount.toLocaleString()} open {totalCount === 1 ? 'grant' : 'grants'}, checked every day.
      </p>

      {opportunities.length > 0 && (
        <div className="mt-8">
          <GrantList grants={opportunities} />
        </div>
      )}
      {totalCount > opportunities.length && (
        <Link href={`/search?types=${type}`} prefetch={false} className="text-link mt-5 inline-block">
          See all {totalCount.toLocaleString()}
        </Link>
      )}

      <div className="mt-16">
        <AlertSignup />
      </div>

      <section className="mt-20">
        <h2 className="section-title">Browse by cause</h2>
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-[17px]">
          {FOCUS_AREAS.map((other) => (
            <li key={other.slug}>
              <Link href={`/grants-for/${other.slug}`} prefetch={false} className="text-link">{other.name}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
