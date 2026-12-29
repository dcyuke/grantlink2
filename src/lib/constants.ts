import type { OpportunityType, FunderType } from '@/types/opportunity'

export const OPPORTUNITY_TYPE_LABELS: Record<OpportunityType, string> = {
  grant: 'Grant',
  fellowship: 'Fellowship',
  prize: 'Prize',
  competition: 'Competition',
  corporate_giving: 'Corporate Giving',
  impact_investment: 'Impact Investment',
  scholarship: 'Scholarship',
  award: 'Award',
  residency: 'Residency',
  accelerator: 'Accelerator',
  other: 'Other',
}

export const FUNDER_TYPE_LABELS: Record<FunderType, string> = {
  private_foundation: 'Private Foundation',
  community_foundation: 'Community Foundation',
  corporate: 'Corporate',
  government_federal: 'Federal Government',
  government_state: 'State Government',
  government_local: 'Local Government',
  individual_donor: 'Individual Donor',
  impact_investor: 'Impact Investor',
  international_org: 'International Organization',
  other: 'Other',
}

export const AMOUNT_PRESETS: { label: string; min: number | null; max: number | null }[] = [
  { label: 'Under $5K', min: null, max: 500000 },
  { label: '$5K – $25K', min: 500000, max: 2500000 },
  { label: '$25K – $100K', min: 2500000, max: 10000000 },
  { label: '$100K – $500K', min: 10000000, max: 50000000 },
  { label: '$500K – $1M', min: 50000000, max: 100000000 },
  { label: '$1M+', min: 100000000, max: null },
]

/** Funder types as people think of them. The first is linked from the homepage. */
export const FUNDER_PRESETS: { label: string; types: FunderType[] }[] = [
  { label: 'Foundations and companies', types: ['private_foundation', 'community_foundation', 'corporate', 'other'] },
  { label: 'Federal government', types: ['government_federal'] },
]

export const DEADLINE_OPTIONS = [
  { value: '30days', label: 'Next 30 days' },
  { value: '90days', label: 'Next 90 days' },
  { value: 'rolling', label: 'Apply any time' },
]

export const ORG_TYPE_OPTIONS = [
  { value: '501c3', label: '501(c)(3) Nonprofit' },
  { value: 'fiscal_sponsor', label: 'Fiscal Sponsorship OK' },
  { value: 'social_enterprise', label: 'Social Enterprise' },
  { value: 'for_profit', label: 'For-Profit Eligible' },
  { value: 'individual', label: 'Individuals' },
  { value: 'government', label: 'Government Entities' },
  { value: 'tribal', label: 'Tribal Organizations' },
]

export const POPULATION_OPTIONS = [
  { value: 'youth', label: 'Youth & Children' },
  { value: 'seniors', label: 'Seniors & Aging' },
  { value: 'women', label: 'Women & Girls' },
  { value: 'lgbtq', label: 'LGBTQ+' },
  { value: 'bipoc', label: 'BIPOC Communities' },
  { value: 'indigenous', label: 'Indigenous Peoples' },
  { value: 'immigrants', label: 'Immigrants & Refugees' },
  { value: 'veterans', label: 'Veterans & Military Families' },
  { value: 'disabilities', label: 'People with Disabilities' },
  { value: 'low_income', label: 'Low-Income Communities' },
  { value: 'rural', label: 'Rural Communities' },
  { value: 'homeless', label: 'Unhoused / Homeless' },
  { value: 'formerly_incarcerated', label: 'Formerly Incarcerated' },
  { value: 'general', label: 'General Population' },
]

export const FOCUS_AREAS = [
  { slug: 'education', name: 'Education & Learning', icon: 'GraduationCap' },
  { slug: 'health', name: 'Health & Wellness', icon: 'Heart' },
  { slug: 'environment', name: 'Environment & Climate', icon: 'Leaf' },
  { slug: 'arts-culture', name: 'Arts & Culture', icon: 'Palette' },
  { slug: 'economic-development', name: 'Economic Development', icon: 'TrendingUp' },
  { slug: 'social-justice', name: 'Social Justice & Equity', icon: 'Scale' },
  { slug: 'youth-development', name: 'Youth Development', icon: 'Users' },
  { slug: 'housing', name: 'Housing & Homelessness', icon: 'Home' },
  { slug: 'food-agriculture', name: 'Food & Agriculture', icon: 'Wheat' },
  { slug: 'technology', name: 'Technology & Innovation', icon: 'Cpu' },
  { slug: 'civic-engagement', name: 'Civic Engagement', icon: 'Vote' },
  { slug: 'international', name: 'International Development', icon: 'Globe' },
  { slug: 'disability', name: 'Disability Rights', icon: 'Accessibility' },
  { slug: 'mental-health', name: 'Mental Health', icon: 'Brain' },
  { slug: 'workforce', name: 'Workforce Development', icon: 'Briefcase' },
  { slug: 'animal-welfare', name: 'Animal Welfare', icon: 'PawPrint' },
  { slug: 'veterans', name: 'Veterans Services', icon: 'Shield' },
  { slug: 'media-journalism', name: 'Media & Journalism', icon: 'Newspaper' },
  { slug: 'science-research', name: 'Science & Research', icon: 'Microscope' },
  { slug: 'community-development', name: 'Community Development', icon: 'Building' },
]

export const US_STATES = [
  { value: 'AL', label: 'Alabama' },
  { value: 'AK', label: 'Alaska' },
  { value: 'AZ', label: 'Arizona' },
  { value: 'AR', label: 'Arkansas' },
  { value: 'CA', label: 'California' },
  { value: 'CO', label: 'Colorado' },
  { value: 'CT', label: 'Connecticut' },
  { value: 'DE', label: 'Delaware' },
  { value: 'DC', label: 'District of Columbia' },
  { value: 'FL', label: 'Florida' },
  { value: 'GA', label: 'Georgia' },
  { value: 'HI', label: 'Hawaii' },
  { value: 'ID', label: 'Idaho' },
  { value: 'IL', label: 'Illinois' },
  { value: 'IN', label: 'Indiana' },
  { value: 'IA', label: 'Iowa' },
  { value: 'KS', label: 'Kansas' },
  { value: 'KY', label: 'Kentucky' },
  { value: 'LA', label: 'Louisiana' },
  { value: 'ME', label: 'Maine' },
  { value: 'MD', label: 'Maryland' },
  { value: 'MA', label: 'Massachusetts' },
  { value: 'MI', label: 'Michigan' },
  { value: 'MN', label: 'Minnesota' },
  { value: 'MS', label: 'Mississippi' },
  { value: 'MO', label: 'Missouri' },
  { value: 'MT', label: 'Montana' },
  { value: 'NE', label: 'Nebraska' },
  { value: 'NV', label: 'Nevada' },
  { value: 'NH', label: 'New Hampshire' },
  { value: 'NJ', label: 'New Jersey' },
  { value: 'NM', label: 'New Mexico' },
  { value: 'NY', label: 'New York' },
  { value: 'NC', label: 'North Carolina' },
  { value: 'ND', label: 'North Dakota' },
  { value: 'OH', label: 'Ohio' },
  { value: 'OK', label: 'Oklahoma' },
  { value: 'OR', label: 'Oregon' },
  { value: 'PA', label: 'Pennsylvania' },
  { value: 'RI', label: 'Rhode Island' },
  { value: 'SC', label: 'South Carolina' },
  { value: 'SD', label: 'South Dakota' },
  { value: 'TN', label: 'Tennessee' },
  { value: 'TX', label: 'Texas' },
  { value: 'UT', label: 'Utah' },
  { value: 'VT', label: 'Vermont' },
  { value: 'VA', label: 'Virginia' },
  { value: 'WA', label: 'Washington' },
  { value: 'WV', label: 'West Virginia' },
  { value: 'WI', label: 'Wisconsin' },
  { value: 'WY', label: 'Wyoming' },
]

export const SORT_OPTIONS = [
  { value: 'relevance', label: 'Recommended' },
  { value: 'deadline_asc', label: 'Soonest deadline' },
  { value: 'amount_desc', label: 'Largest amount' },
  { value: 'amount_asc', label: 'Smallest amount' },
  { value: 'newest', label: 'Newest' },
]
