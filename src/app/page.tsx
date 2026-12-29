import Link from 'next/link'
import { AlertSignup } from '@/components/alert-signup'
import { HeroSection } from '@/components/home/hero-section'
import { GrantList } from '@/components/opportunity/grant-list'
import { getHomepageData } from '@/lib/data'
import { FOCUS_AREAS, FUNDER_PRESETS } from '@/lib/constants'
import { safeJsonLd } from '@/lib/safe-json-ld'
import type { OpportunityListItem } from '@/types/opportunity'
import type { Metadata } from 'next'

// Cache this for a day instead of rendering it on every request. The daily
// scrape and admin approvals refresh it sooner (see lib/revalidate.ts).
export const revalidate = 86400

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'GrantLink',
  url: 'https://grantlink.org',
  description:
    'Discover grants, fellowships, prizes, and funding opportunities for nonprofits and social enterprises.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://grantlink.org/search?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
}

export default async function HomePage() {
  const data = await getHomepageData()
  const lastChecked =
    data.lastChecked &&
    new Date(data.lastChecked).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' })
  const areas = FOCUS_AREAS.filter((area) => data.focusAreaCounts[area.slug])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }}
      />
      <HeroSection opportunityCount={data.opportunityCount} lastChecked={lastChecked} />

      <div className="page space-y-20 pt-16">
        <GrantSection
          title="Good places to start"
          intro="Grants from foundations and companies. They usually take less work to apply for than federal ones."
          grants={data.foundation}
          href={`/search?funderTypes=${FUNDER_PRESETS[0].types.join(',')}`}
          linkText={`See all ${data.foundationCount}`}
        />

        <section>
          <h2 className="section-title">Browse by cause</h2>
          <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((area) => (
              <li key={area.slug} className="border-b border-border">
                <Link
                  href={`/grants-for/${area.slug}`}
                  prefetch={false}
                  className="group flex items-baseline justify-between gap-4 py-3.5"
                >
                  <span className="text-[17px] font-medium underline-offset-4 group-hover:text-primary group-hover:underline">
                    {area.name}
                  </span>
                  <span className="tabular-nums text-muted-foreground">{data.focusAreaCounts[area.slug]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <GrantSection
          title="Federal grants due soon"
          grants={data.closingSoon}
          href="/search?deadline=30days&sort=deadline_asc"
          linkText="See everything due in 30 days"
        />

        <AlertSignup />

        <GrantSection
          title="New this week"
          grants={data.recentlyAdded}
          href="/search?newThisWeek=true&sort=newest"
          linkText="See everything new"
        />
      </div>
    </>
  )
}

interface GrantSectionProps {
  title: string
  intro?: string
  grants: OpportunityListItem[]
  href: string
  linkText: string
}

function GrantSection({ title, intro, grants, href, linkText }: GrantSectionProps) {
  if (grants.length === 0) return null

  return (
    <section>
      <h2 className="section-title">{title}</h2>
      {intro && <p className="mt-2 text-[17px] text-muted-foreground">{intro}</p>}
      <div className="mt-6">
        <GrantList grants={grants} />
      </div>
      <Link href={href} prefetch={false} className="text-link mt-5 inline-block text-[15px]">
        {linkText}
      </Link>
    </section>
  )
}
