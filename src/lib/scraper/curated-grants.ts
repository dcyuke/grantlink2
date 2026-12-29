import type { FunderType, OpportunityType } from '@/types/opportunity'

/**
 * Foundation grants that small nonprofits can apply for, each read on the
 * funder's own website before being added here. Foundations have no shared feed
 * like Grants.gov, so this list is kept by hand and the nightly job:
 *
 *  - publishes it (see sync-curated.ts), so editing this file is all it takes
 *  - moves each grant to its next deadline, and closes it after the last one
 *  - opens `sourceUrl` and looks for `confirm`. If the funder's page no longer
 *    says it, the grant is taken off the site until someone rechecks it here
 *
 * To add one: read the funder's page, write down only what it says, and pick a
 * short `confirm` phrase that would change if the dates or rules did. Skip
 * programs that are invitation-only or closed to unsolicited requests.
 */
export interface CuratedGrant {
  slug: string
  title: string
  funder: {
    slug: string
    name: string
    type: FunderType
    website: string
    headquarters: string | null
    description: string
  }
  type: OpportunityType
  summary: string
  description: string
  eligibility: string
  /** US dollars. `display` is what people see. */
  amount: { min?: number; max?: number; display: string }
  /** Every known deadline (YYYY-MM-DD) in order, or 'rolling' if there is none. */
  deadlines: string[] | 'rolling'
  /** First day applications are accepted, if they aren't open yet. */
  opens?: string
  /** For when the funder has named a month but no exact dates. Hidden after `until`. */
  deadlineNote?: { text: string; until: string }
  focusAreas: string[]
  orgTypes: string[]
  /** 'US' for nationwide, or state codes. */
  geography: string[]
  where: string
  requiresLoi?: boolean
  fiscalSponsorOk?: boolean
  applyUrl: string
  sourceUrl: string
  confirm: string
  /** When a person last read the funder's page. */
  checkedOn: string
}

export const CURATED_GRANTS: CuratedGrant[] = [
  {
    slug: 'clif-family-foundation-open-call',
    title: 'Clif Family Foundation Open Call',
    funder: {
      slug: 'clif-family-foundation', name: 'Clif Family Foundation', type: 'private_foundation',
      website: 'https://cliffamilyfoundation.org', headquarters: null,
      description: 'Supports grassroots groups working on food systems, the environment and healthy communities.',
    },
    type: 'grant',
    summary: 'General operating support for grassroots nonprofits working on healthy food, regenerative farming, the environment and community health.',
    description: 'One-year grants that support general operating costs. The foundation reviews applications twice a year, with deadlines on March 1 and August 3, and announces grants about four months later.\n\nPriority goes to groups that work at the grassroots level, have strong community ties, focus mainly on the United States and its territories, and have an operating budget under $8 million.\n\nNot funded: capital construction, endowments, fundraising events, individuals, government agencies, religious organizations, media projects, summer camps, and food banks that aren’t part of wider change.',
    eligibility: 'Registered 501(c)(3) organizations, or groups with a 501(c)(3) fiscal sponsor.',
    amount: { min: 5000, max: 50000, display: '$5K – $50K' },
    deadlines: ['2027-03-01', '2027-08-03'],
    focusAreas: ['food-agriculture', 'environment', 'health'],
    orgTypes: ['501c3', 'fiscal_sponsor'], geography: ['US'], where: 'United States', fiscalSponsorOk: true,
    applyUrl: 'https://cliffamilyfoundation.org/grants-program',
    sourceUrl: 'https://cliffamilyfoundation.org/grants-program',
    confirm: 'deadlines are March 1 and August 3', checkedOn: '2026-12-29',
  },
  {
    slug: 'lawrence-foundation-grants',
    title: 'Lawrence Foundation Grants',
    funder: {
      slug: 'lawrence-foundation', name: 'The Lawrence Foundation', type: 'private_foundation',
      website: 'https://thelawrencefoundation.org', headquarters: null,
      description: 'A family foundation that makes unrestricted grants for the environment, human services and disaster relief.',
    },
    type: 'grant',
    summary: 'Unrestricted grants for US nonprofits working on the environment, human services or disaster relief. Awarded twice a year.',
    description: 'Grants typically range from $5,000 to $10,000. Whether you ask for operating or project costs, every grant is issued as unrestricted funding. Multi-year grants are rare.\n\nThere are two rounds a year. Applications are due by midnight Central Time on April 30 or October 31, through the Common Grant Application website.\n\nNot funded: individuals, for-profit businesses, and international charities that aren’t qualified in the US.',
    eligibility: 'US-based qualified charitable organizations.',
    amount: { min: 5000, max: 10000, display: '$5K – $10K' },
    deadlines: ['2027-04-30', '2027-10-31'],
    focusAreas: ['environment', 'social-justice'],
    orgTypes: ['501c3'], geography: ['US'], where: 'United States',
    applyUrl: 'https://thelawrencefoundation.org/application-process/',
    sourceUrl: 'https://thelawrencefoundation.org/application-process/',
    confirm: 'either April 30 or October 31', checkedOn: '2026-12-29',
  },
  {
    slug: 'vilcek-foundation-grants-2027',
    title: 'Vilcek Foundation Grants for Nonprofits',
    funder: {
      slug: 'vilcek-foundation', name: 'Vilcek Foundation', type: 'private_foundation',
      website: 'https://vilcek.org', headquarters: 'New York, NY',
      description: 'Raises awareness of immigrant contributions in the United States and supports the arts and sciences.',
    },
    type: 'grant',
    summary: 'Grants for nonprofits in the arts, sciences and humanities, including work that highlights immigrant contributions.',
    description: 'The Vilcek Foundation invites applications from nonprofits whose work fits its mission across the arts, sciences and humanities. Applications for 2027 are open until March 31, 2027 at 11:59 p.m. Eastern Time.\n\nThis is a competitive program: in 2026 the foundation made 12 grants from more than 1,900 applications.',
    eligibility: '501(c)(3) organizations. Fiscally sponsored projects aren’t eligible.',
    amount: { min: 5000, max: 20000, display: '$5K – $20K' },
    deadlines: ['2027-03-31'],
    focusAreas: ['arts-culture', 'science-research'],
    orgTypes: ['501c3'], geography: ['US'], where: 'United States',
    applyUrl: 'https://vilcek.org/grants/application-guidelines/',
    sourceUrl: 'https://vilcek.org/grants/application-guidelines/',
    confirm: 'March 31, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'fruitguys-community-fund-2027',
    title: 'FruitGuys Community Fund: Small Farm Grants',
    funder: {
      slug: 'fruitguys-community-fund', name: 'The FruitGuys Community Fund', type: 'other',
      website: 'https://fruitguyscommunityfund.org', headquarters: null,
      description: 'Small grants for sustainability projects at small farms and agricultural nonprofits.',
    },
    type: 'grant',
    summary: 'Small grants for sustainability projects at small US farms and agricultural nonprofits.',
    description: 'Grants of up to $5,000. Requests between $2,000 and $4,000 are strongly encouraged, because smaller requests let the fund support more growers. The 2027 application window is December 14, 2026 to January 31, 2027.',
    eligibility: 'Agricultural 501(c)(3) nonprofits operating for at least 3 years, and small US farms of 250 acres or less that have been active for at least 2 years.',
    amount: { min: 2000, max: 5000, display: 'Up to $5K' },
    deadlines: ['2027-01-31'],
    focusAreas: ['food-agriculture', 'environment'],
    orgTypes: ['501c3', 'for_profit'], geography: ['US'], where: 'United States',
    applyUrl: 'https://fruitguyscommunityfund.org/apply/',
    sourceUrl: 'https://fruitguyscommunityfund.org/apply/',
    confirm: 'January 31, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'literary-arts-fund-general-operating-2027',
    title: 'Literary Arts Fund General Operating Grants',
    funder: {
      slug: 'literary-arts-fund', name: 'Literary Arts Fund', type: 'private_foundation',
      website: 'https://literaryartsfund.org', headquarters: null,
      description: 'Supports US literary nonprofits, presses and publications that serve adult writers.',
    },
    type: 'grant',
    summary: 'Unrestricted funding for US literary nonprofits, presses and publications that serve adult writers of fiction, nonfiction and poetry.',
    description: 'General operating grants pay for an organization’s mission, activities and running costs. Each is paid at once and can be used over several years.\n\nThe open call runs from January 7 to February 11, 2027, with an information session on January 13. Applicants hear back in July 2027.',
    eligibility: 'Independent nonprofit or fiscally sponsored literary organizations, presses and publications based in the US, established for 3 years or more, with an annual operating budget of at least $50,000. Not for groups whose main mission is serving young writers.',
    amount: { display: 'Amount varies' },
    deadlines: ['2027-02-11'], opens: '2027-01-07',
    focusAreas: ['arts-culture'],
    orgTypes: ['501c3', 'fiscal_sponsor'], geography: ['US'], where: 'United States', fiscalSponsorOk: true,
    applyUrl: 'https://literaryartsfund.org/grants/',
    sourceUrl: 'https://literaryartsfund.org/grants/',
    confirm: 'February 11, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'graham-foundation-grants-to-organizations-2027',
    title: 'Graham Foundation Grants to Organizations',
    funder: {
      slug: 'graham-foundation', name: 'Graham Foundation', type: 'private_foundation',
      website: 'https://www.grahamfoundation.org', headquarters: 'Chicago, IL',
      description: 'Supports projects about architecture and its role in the arts, culture and society.',
    },
    type: 'grant',
    summary: 'Production and presentation grants for exhibitions, films, publications and public programs about architecture and the designed environment.',
    description: 'These grants help take a project from idea to public presentation. Examples include exhibitions, film and video, web projects, publications and public programs. It is a single-stage application.\n\nApplications open January 15, 2027 and close February 25, 2027 at 5 p.m. Central Time. Decisions come by June 30, for projects that start after September 15, 2027.',
    eligibility: 'Nonprofit organizations. Other organizations may qualify when the project clearly serves the public interest.',
    amount: { display: 'Amount varies' },
    deadlines: ['2027-02-25'], opens: '2027-01-15',
    focusAreas: ['arts-culture'],
    orgTypes: ['501c3'], geography: ['US'], where: 'United States and international',
    applyUrl: 'https://www.grahamfoundation.org/grant_programs/?mode=organizations',
    sourceUrl: 'https://www.grahamfoundation.org/grant_programs/?mode=organizations',
    confirm: 'February 25, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'together-in-purpose-open-call',
    title: 'Together in Purpose Open Call',
    funder: {
      slug: 'macarthur-foundation', name: 'MacArthur Foundation', type: 'private_foundation',
      website: 'https://www.macfound.org', headquarters: 'Chicago, IL',
      description: 'A national private foundation based in Chicago.',
    },
    type: 'grant',
    summary: 'Flexible three-year grants for community-led groups that already work together across differences to solve local problems.',
    description: 'A $26 million national open call run by Lever for Change for the MacArthur Foundation and partners. It is aimed at locally rooted collaborations that have worked together, formally or informally, for a few years.\n\nThere are two dates. You must register by January 14, 2027 at 5 p.m. Central Time, then submit the full application by February 9, 2027 at 5 p.m. Central Time. Awards are expected by the end of 2027.',
    eligibility: 'Community-led collaborations in the United States. The application site has a short readiness check that tells you if you’re eligible.',
    amount: { min: 500000, max: 1000000, display: '$500K – $1M over 3 years' },
    deadlines: ['2027-01-14'],
    focusAreas: ['community-development', 'civic-engagement'],
    orgTypes: ['501c3'], geography: ['US'], where: 'United States',
    applyUrl: 'https://www.leverforchange.org/open-calls/together-in-purpose',
    sourceUrl: 'https://www.leverforchange.org/open-calls/together-in-purpose',
    confirm: 'January 14, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'nathan-cummings-foundation-letters-of-inquiry',
    title: 'Nathan Cummings Foundation Grants',
    funder: {
      slug: 'nathan-cummings-foundation', name: 'Nathan Cummings Foundation', type: 'private_foundation',
      website: 'https://nathancummings.org', headquarters: 'New York, NY',
      description: 'Funds work for racial, economic and environmental justice.',
    },
    type: 'grant',
    summary: 'Year-round letters of inquiry for work on racial, economic and environmental justice, with particular interest in the US South.',
    description: 'Start with a letter of inquiry through the online portal. The foundation reviews them on a rolling basis and replies within 12 weeks.\n\nMost grants are between $50,000 and $250,000. Venture Grants, of up to $100,000 for one year, are meant for new relationships and new ideas. Its largest multi-year grants are by invitation only.',
    eligibility: 'Organizations working on racial, economic and environmental justice. Individuals and 501(c)(4) organizations aren’t eligible.',
    amount: { min: 50000, max: 250000, display: '$50K – $250K' },
    deadlines: 'rolling',
    focusAreas: ['social-justice', 'environment', 'economic-development'],
    orgTypes: ['501c3'], geography: ['US'], where: 'United States', requiresLoi: true,
    applyUrl: 'https://nathancummings.org/become-a-partner/',
    sourceUrl: 'https://nathancummings.org/become-a-partner/',
    confirm: 'year-round', checkedOn: '2026-12-29',
  },
  {
    slug: 'wk-kellogg-foundation-letters-of-inquiry',
    title: 'W.K. Kellogg Foundation Grants',
    funder: {
      slug: 'wk-kellogg-foundation', name: 'W.K. Kellogg Foundation', type: 'private_foundation',
      website: 'https://www.wkkf.org', headquarters: 'Battle Creek, MI',
      description: 'Works for thriving children, working families and equitable communities.',
    },
    type: 'grant',
    summary: 'Always open to letters of inquiry for work that helps children, working families and communities thrive.',
    description: 'There are no grant cycles or deadlines. Register in the foundation’s online system and submit a short letter of inquiry. You’ll hear back within 30 business days. If you’re invited to send a full proposal, review takes about 60 business days.\n\nUp to two-thirds of its funding goes to its priority places: Michigan, Mississippi, New Mexico and New Orleans, plus parts of Mexico and Haiti. It also funds work across the US and with sovereign tribes.',
    eligibility: 'Check the foundation’s priorities and what it doesn’t fund before you write.',
    amount: { display: 'Amount varies' },
    deadlines: 'rolling',
    focusAreas: ['youth-development', 'education', 'health', 'economic-development'],
    orgTypes: ['501c3', 'tribal'], geography: ['US'], where: 'US, especially MI, MS, NM and New Orleans', requiresLoi: true,
    applyUrl: 'https://www.wkkf.org/grantseekers/',
    sourceUrl: 'https://www.wkkf.org/grantseekers/',
    confirm: 'application process is always open', checkedOn: '2026-12-29',
  },
  {
    slug: 'awesome-foundation-monthly-grants',
    title: 'Awesome Foundation Monthly Grants',
    funder: {
      slug: 'awesome-foundation', name: 'The Awesome Foundation', type: 'other',
      website: 'https://www.awesomefoundation.org', headquarters: null,
      description: 'Volunteer-run local chapters that each give away $1,000 at a time.',
    },
    type: 'grant',
    summary: '$1,000 with no strings attached for a good local idea, awarded every month by volunteer chapters.',
    description: 'Each chapter is run by local volunteers who pool their own money and choose their own projects. The application is short and the money comes with no conditions.',
    eligibility: 'Anyone with a project: groups, organizations and individuals.',
    amount: { min: 1000, max: 1000, display: '$1,000' },
    deadlines: 'rolling',
    focusAreas: ['community-development', 'arts-culture'],
    orgTypes: ['501c3', 'individual'], geography: ['US'], where: 'United States and other countries',
    applyUrl: 'https://www.awesomefoundation.org/en',
    sourceUrl: 'https://www.awesomefoundation.org/en',
    confirm: '$1,000 grants every month', checkedOn: '2026-12-29',
  },
  {
    slug: 'pollination-project-daily-grants',
    title: 'The Pollination Project Daily Grants',
    funder: {
      slug: 'pollination-project', name: 'The Pollination Project', type: 'other',
      website: 'https://thepollinationproject.org', headquarters: null,
      description: 'Seed funding for volunteer-led grassroots projects around the world.',
    },
    type: 'grant',
    summary: 'Seed grants for small, volunteer-led projects that are just getting started.',
    description: 'Applications are reviewed on a rolling basis by volunteer advisors, most of them past grantees. They close briefly at the end of each year and reopen on January 1, 2027.\n\nIt funds early-stage projects with a total budget under $10,000.',
    eligibility: 'Individuals, informal groups and early-stage nonprofits anywhere in the world. The work must be volunteer-led with no paid staff, already underway, and run by a group with a budget under $50,000.',
    amount: { display: 'Seed grants' },
    deadlines: 'rolling', opens: '2027-01-01',
    focusAreas: ['community-development', 'environment', 'social-justice', 'animal-welfare'],
    orgTypes: ['501c3', 'individual'], geography: ['US'], where: 'Worldwide',
    applyUrl: 'https://thepollinationproject.org/apply/',
    sourceUrl: 'https://thepollinationproject.org/apply/',
    confirm: 'rolling basis', checkedOn: '2026-12-29',
  },
  {
    slug: 'goldseker-foundation-grants',
    title: 'Goldseker Foundation Grants (Baltimore)',
    funder: {
      slug: 'goldseker-foundation', name: 'Goldseker Foundation', type: 'private_foundation',
      website: 'https://goldsekerfoundation.org', headquarters: 'Baltimore, MD',
      description: 'Invests in community development, education and the nonprofit sector in Baltimore.',
    },
    type: 'grant',
    summary: 'Mostly general operating support for nonprofits in Baltimore City working on community development and education.',
    description: 'Letters of inquiry are accepted on a rolling basis and reviewed four times a year. Send yours at least 10 to 12 weeks before the meeting you’re aiming for. New applicants are encouraged to get in touch before writing.\n\nMost grants are between $25,000 and $100,000 a year.',
    eligibility: 'Nonprofits working in Baltimore City. Projects based only in surrounding counties aren’t funded.',
    amount: { min: 25000, max: 100000, display: '$25K – $100K' },
    deadlines: 'rolling',
    focusAreas: ['community-development', 'education'],
    orgTypes: ['501c3'], geography: ['MD'], where: 'Baltimore City, Maryland', requiresLoi: true,
    applyUrl: 'https://goldsekerfoundation.org/grantmaking/how-to-apply/',
    sourceUrl: 'https://goldsekerfoundation.org/grantmaking/faqs/',
    confirm: 'on a rolling basis', checkedOn: '2026-12-29',
  },
  {
    slug: 'community-foundation-northeast-florida-small-organization-grants',
    title: 'Small Organization Grants (Northeast Florida)',
    funder: {
      slug: 'community-foundation-northeast-florida', name: 'The Community Foundation for Northeast Florida', type: 'community_foundation',
      website: 'https://www.jaxcf.org', headquarters: 'Jacksonville, FL',
      description: 'The community foundation for the Jacksonville region.',
    },
    type: 'grant',
    summary: 'One-time grants for small nonprofits in the Jacksonville area, for programs or for strengthening the organization.',
    description: 'For organizations with annual budgets under $150,000. Grants can pay for neighborhood projects, basic needs such as food and clothing, or strengthening the organization itself.\n\nApplications are due January 13, 2027 at 11:59 p.m. Applicants hear back on March 1.',
    eligibility: '501(c)(3) public charities, private operating foundations and religious institutions with a 2-year work history, located in and serving Baker, Clay, Duval, Nassau, Putnam or St. Johns county.',
    amount: { max: 2500, display: 'Up to $2,500' },
    deadlines: ['2027-01-13'],
    focusAreas: ['community-development', 'food-agriculture'],
    orgTypes: ['501c3'], geography: ['FL'], where: 'Northeast Florida (6 counties)',
    applyUrl: 'https://www.jaxcf.org/grants/small-organization-grants/',
    sourceUrl: 'https://www.jaxcf.org/grants/small-organization-grants/',
    confirm: 'January 13, 2027', checkedOn: '2026-12-29',
  },
  {
    slug: 'dollar-general-literacy-foundation-grants-2027',
    title: 'Dollar General Literacy Foundation Grants',
    funder: {
      slug: 'dollar-general-literacy-foundation', name: 'Dollar General Literacy Foundation', type: 'corporate',
      website: 'https://www.dgliteracy.org', headquarters: 'Goodlettsville, TN',
      description: 'Funds adult, family, summer and youth literacy programs.',
    },
    type: 'corporate_giving',
    summary: 'Grants for adult literacy, family literacy and summer reading programs. The next round opens in January 2027.',
    description: 'Three programs open in January 2027: Adult Literacy, Family Literacy and Summer Reading. Youth Literacy grants, for schools, libraries and nonprofits helping K-12 students who are behind in reading, open in spring 2027. The foundation hasn’t posted exact dates yet.',
    eligibility: 'Nonprofits that run literacy programs. Schools and libraries can also apply for the summer reading and youth programs. Each program has its own rules.',
    amount: { display: 'Amount varies' },
    deadlines: [], deadlineNote: { text: 'Opens January 2027', until: '2027-01-31' },
    focusAreas: ['education', 'youth-development'],
    orgTypes: ['501c3', 'government'], geography: ['US'], where: 'United States',
    applyUrl: 'https://www.dgliteracy.org/grant-programs/',
    sourceUrl: 'https://www.dgliteracy.org/grant-programs/',
    confirm: 'open in January 2027', checkedOn: '2026-12-29',
  },
]

/**
 * Listings added by hand in March 2026 that turned out not to be programs a
 * nonprofit can apply to: the funder doesn't take unsolicited requests, the
 * program ended, or the link only led to a general page. Checked against the
 * funders' own sites on 2026-12-29. The nightly job keeps them off the site.
 */
export const RETIRED_SLUGS = [
  'ashoka-fellowship',
  'ben-jerrys-grassroots-grants',
  'bofa-community-homeownership',
  'community-health-worker-fund',
  'digital-equity-initiative',
  'figs-rapid-relief-grants',
  'ford-creativity-free-expression',
  'ford-gender-racial-ethnic-justice',
  'gates-global-health-discovery',
  'google-ai-social-good',
  'impact-investing-clean-energy',
  'knight-community-fund',
  'lgbtq-equity-fund',
  'macarthur-climate-solutions',
  'microsoft-ai-good',
  'microsoft-tech-social-impact',
  'rwjf-evidence-action',
  'skoll-award-social-innovation',
  'social-enterprise-startup-fund',
  'surdna-thriving-cultures',
]
