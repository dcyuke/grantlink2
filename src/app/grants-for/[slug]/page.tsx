import { notFound } from 'next/navigation'
import Link from 'next/link'
import { GrantList } from '@/components/opportunity/grant-list'
import { AlertSignup } from '@/components/alert-signup'
import { searchOpportunities } from '@/lib/data'
import { FOCUS_AREAS } from '@/lib/constants'
import { safeJsonLd } from '@/lib/safe-json-ld'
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
  const area = FOCUS_AREAS.find((a) => a.slug === slug)
  if (!area) return {}

  const title = `Grants for ${area.name}`
  const description = `Discover grants, fellowships, and funding opportunities for ${area.name.toLowerCase()}. Browse open opportunities from foundations, corporations, and government agencies.`
  const url = `https://grantlink.org/grants-for/${slug}`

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

export default async function GrantsForPage({ params }: PageProps) {
  const { slug } = await params
  const area = FOCUS_AREAS.find((a) => a.slug === slug)
  if (!area) notFound()

  const { opportunities, totalCount } = await searchOpportunities({
    focusAreas: [slug],
    page: 1,
  })

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Grants for ${area.name}`,
    description: `Funding opportunities focused on ${area.name.toLowerCase()}`,
    url: `https://grantlink.org/grants-for/${slug}`,
  }

  return (
    <div className="page pt-8 sm:pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <h1 className="section-title sm:text-5xl">Grants for {area.name}</h1>
      <p className="mt-3 text-lg text-muted-foreground">
        {totalCount.toLocaleString()} open {totalCount === 1 ? 'grant' : 'grants'}, checked every day.
      </p>

      {opportunities.length > 0 && (
        <div className="mt-8">
          <GrantList grants={opportunities} />
        </div>
      )}
      {totalCount > opportunities.length && (
        <Link href={`/search?focusAreas=${slug}`} prefetch={false} className="text-link mt-5 inline-block">
          See all {totalCount.toLocaleString()}
        </Link>
      )}

      <div className="mt-16">
        <AlertSignup focusArea={slug} />
      </div>

      <section className="mt-20">
        <h2 className="section-title">Browse other causes</h2>
        <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-3 text-[17px]">
          {FOCUS_AREAS.filter((other) => other.slug !== slug).map((other) => (
            <li key={other.slug}>
              <Link href={`/grants-for/${other.slug}`} prefetch={false} className="text-link">{other.name}</Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
