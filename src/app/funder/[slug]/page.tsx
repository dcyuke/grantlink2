import { notFound } from 'next/navigation'
import Link from 'next/link'
import { GrantList } from '@/components/opportunity/grant-list'
import { getFunderBySlug } from '@/lib/data'
import { formatCurrency } from '@/lib/utils'
import { FUNDER_TYPE_LABELS } from '@/lib/constants'
import { safeJsonLd } from '@/lib/safe-json-ld'
import type { Metadata } from 'next'
import type { FunderType } from '@/types/opportunity'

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
  const result = await getFunderBySlug(slug)
  if (!result) return {}

  const { funder } = result
  const description = funder.description
    || `Browse grants and funding opportunities from ${funder.name} on GrantLink.`
  const url = `https://grantlink.org/funder/${slug}`

  return {
    title: funder.name,
    description,
    openGraph: {
      title: `${funder.name} | GrantLink`,
      description,
      url,
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title: `${funder.name} | GrantLink`,
      description,
    },
    alternates: {
      canonical: url,
    },
  }
}

export default async function FunderPage({ params }: PageProps) {
  const { slug } = await params
  const result = await getFunderBySlug(slug)
  if (!result) notFound()

  const { funder, opportunities } = result

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: funder.name,
    description: funder.description,
    url: funder.website_url || `https://grantlink.org/funder/${slug}`,
    ...(funder.headquarters ? { address: { '@type': 'PostalAddress', addressLocality: funder.headquarters } } : {}),
  }

  const facts = [
    FUNDER_TYPE_LABELS[funder.funder_type as FunderType],
    funder.headquarters,
    funder.total_giving ? `${formatCurrency(funder.total_giving)} given in total` : null,
  ].filter(Boolean)

  return (
    <div className="page pt-8 sm:pt-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <header className="max-w-3xl">
        <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{funder.name}</h1>
        <p className="mt-3 text-muted-foreground">{facts.join(' \u00b7 ')}</p>
        {funder.description && <p className="mt-5 text-[17px] leading-relaxed text-foreground/85">{funder.description}</p>}
        {funder.website_url && (
          <a href={funder.website_url} target="_blank" rel="noopener noreferrer" className="text-link mt-4 inline-block">
            Visit their website
          </a>
        )}
      </header>

      <section className="mt-14">
        <h2 className="section-title">
          {opportunities.length > 0 ? 'Open grants' : 'No open grants right now'}
        </h2>
        {opportunities.length > 0 ? (
          <div className="mt-6">
            <GrantList grants={opportunities} />
          </div>
        ) : (
          <p className="mt-3 text-[17px] text-muted-foreground">
            We don’t know of a program from this funder that’s taking applications.{' '}
            <Link href="/search" prefetch={false} className="text-link">See all open grants</Link>
          </p>
        )}
      </section>
    </div>
  )
}
