import type { Metadata } from 'next'
import { PartnerMatcher } from './partner-matcher'

export const metadata: Metadata = {
  title: 'Company Funders for Nonprofits',
  description:
    'Find corporate partners, collaborative funds, and intermediary grantmakers for small and mid-sized nonprofits. Match your focus areas with funders who support organizations like yours.',
  openGraph: {
    title: 'Company Funders for Nonprofits',
    description:
      'Find corporate partners and grantmakers for small and mid-sized nonprofits.',
    url: 'https://grantlink.org/partners',
  },
}

export default function PartnersPage() {
  return (
    <div className="page pt-8 sm:pt-12">
      <h1 className="section-title sm:text-5xl">Company funders</h1>
      <p className="mb-10 mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Companies that give to small and mid-sized nonprofits, through grants, sponsorships or volunteers. Pick your
        causes to see who fits, then check their giving page for what’s open.
      </p>

      <PartnerMatcher />
    </div>
  )
}
