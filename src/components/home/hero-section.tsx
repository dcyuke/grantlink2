'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Search,
  CalendarClock,
  BarChart3,
  Building2,
  ClipboardCheck,
  Handshake,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

const QUICK_FILTERS = [
  { label: 'Grants', param: 'types=grant' },
  { label: 'Fellowships', param: 'types=fellowship' },
  { label: 'Prizes', param: 'types=prize,competition' },
  { label: 'Corporate Giving', param: 'types=corporate_giving' },
  { label: 'Impact Investment', param: 'types=impact_investment' },
  { label: 'Accelerators', param: 'types=accelerator' },
]

const SEARCH_EGGS: Record<string, string> = {
  'free money': "If only! But these grants are pretty close.",
  'help': "That's what we're here for!",
  'nonprofit life': "We see you. Coffee helps. Grants help more.",
  'drew': "Oh hey, that's the person who built this!",
  'yukelson': "The creator sends their regards!",
  'the answer': "42. But also, try searching for 'education'.",
}

const TOOL_CARDS = [
  {
    icon: Search,
    title: 'Find Funding',
    desc: 'Grants, fellowships, and corporate giving for smaller orgs',
    href: '/search',
  },
  {
    icon: BarChart3,
    title: 'Measure Impact',
    desc: 'Simple metrics and funder-ready reports',
    href: '/impact',
  },
  {
    icon: ClipboardCheck,
    title: 'Grant Readiness Assessment',
    desc: 'See if your org is ready to apply for grants',
    href: '/readiness',
  },
  {
    icon: Handshake,
    title: 'Match Partners',
    desc: 'Corporate funders who support smaller nonprofits',
    href: '/partners',
  },
  {
    icon: Building2,
    title: 'Org Profile',
    desc: 'One profile that connects every tool you need',
    href: '/organization',
  },
]

interface HeroSectionProps {
  deadlinesThisMonth?: number
}

export function HeroSection({ deadlinesThisMonth }: HeroSectionProps) {
  const [query, setQuery] = useState('')
  const [secretMessage, setSecretMessage] = useState<string | null>(null)
  const router = useRouter()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    const egg = SEARCH_EGGS[q.toLowerCase()]
    if (egg) {
      setSecretMessage(egg)
      setTimeout(() => {
        setSecretMessage(null)
        router.push(`/search?q=${encodeURIComponent(q)}`)
      }, 2000)
      return
    }
    if (q) {
      router.push(`/search?q=${encodeURIComponent(q)}`)
    } else {
      router.push('/search')
    }
  }

  return (
    <section className="relative overflow-hidden bg-hero-bg">
      {/* Dynamic gradient blobs — shades of green */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-[oklch(0.85_0.08_145_/_0.30)] blur-[118px] will-change-transform animate-blob-drift" />
        <div className="absolute -top-20 -right-40 h-[500px] w-[500px] rounded-full bg-[oklch(0.88_0.06_160_/_0.25)] blur-[118px] will-change-transform animate-blob-drift animation-delay-200" />
        <div className="absolute -bottom-40 left-1/3 h-[400px] w-[400px] rounded-full bg-[oklch(0.82_0.05_130_/_0.20)] blur-[118px] will-change-transform animate-blob-drift animation-delay-400" />
      </div>

      <div className="relative container mx-auto px-4 pb-16 pt-24 md:pb-28 md:pt-32">
        {/* Large serif display heading */}
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-8 inline-block rounded-full border border-hero-border bg-hero-card/50 px-5 py-2 backdrop-blur-sm">
            <p className="text-sm font-extrabold tracking-[0.2em] uppercase text-primary">
              Built for small and mid-sized nonprofits
            </p>
          </div>

          <h1 className="mb-6 font-serif text-5xl font-extrabold tracking-tight text-hero-fg sm:text-6xl md:text-7xl lg:text-[5.5rem] lg:leading-[1.05] animate-fade-in-up">
            Your Mission.{' '}
            <span className="text-primary">
              One Platform.
            </span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-hero-muted md:text-xl animate-fade-in-up animation-delay-200">
            Find the right grants, measure your impact, and build the case funders want to see — all in one place for small and mid-sized nonprofits.
          </p>

          {/* Deadline counter badge */}
          {deadlinesThisMonth != null && deadlinesThisMonth > 0 && (
            <div className="mb-8 inline-flex items-center gap-2 rounded-full bg-primary/15 px-4 py-1.5 text-sm font-medium text-primary">
              <CalendarClock className="h-4 w-4" />
              {deadlinesThisMonth} deadline{deadlinesThisMonth === 1 ? '' : 's'} closing this month
            </div>
          )}

          {/* Search bar — pill shape */}
          <form onSubmit={handleSearch} className="mx-auto mb-6 max-w-2xl animate-fade-in-up animation-delay-400">
            <div className="flex items-center gap-2 rounded-full border border-hero-border bg-hero-input-bg p-1.5 shadow-lg shadow-primary/5 transition-all focus-within:border-primary/60 focus-within:shadow-primary/10">
              <div className="flex flex-1 items-center gap-3 pl-4">
                <Search className="h-5 w-5 shrink-0 text-hero-muted/60" />
                <input
                  id="search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search grants, fellowships, focus areas..."
                  className="w-full bg-transparent py-2.5 text-base text-hero-fg outline-none placeholder:text-hero-muted/50"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0 rounded-full px-6">
                Search
              </Button>
            </div>
            {secretMessage && (
              <p className="mt-3 animate-[success-pop_0.3s_ease-out] text-sm font-medium text-primary">
                {secretMessage}
              </p>
            )}
          </form>

          {/* Quick filter pills */}
          <div className="mb-16 flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm text-hero-muted/60">Quick search:</span>
            {QUICK_FILTERS.map((filter) => (
              <Link
                key={filter.label}
                href={`/search?${filter.param}`}
                prefetch={false}
                className="rounded-full border border-hero-border/60 bg-transparent px-4 py-1.5 text-sm text-hero-muted transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-hero-fg"
              >
                {filter.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Tool cards — minimal grid with thin top borders */}
        <div className="mx-auto mt-20 max-w-5xl">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-5">
            {TOOL_CARDS.map((tool) => (
              <Link
                key={tool.title}
                href={tool.href}
                prefetch={tool.href.startsWith('/search') ? false : undefined}
                className="group flex flex-col border-t border-hero-border pt-5"
              >
                <tool.icon className="mb-3 h-5 w-5 text-hero-muted transition-colors group-hover:text-primary" />
                <h3 className="text-sm font-semibold text-hero-fg">{tool.title}</h3>
                <p className="mt-1 text-[12px] leading-snug text-hero-muted">{tool.desc}</p>
                <ArrowRight className="mt-3 h-3.5 w-3.5 text-hero-muted/30 transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
