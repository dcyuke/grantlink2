'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'
import { Button } from '@/components/ui/button'

const SEARCH_EGGS: Record<string, string> = {
  'free money': 'If only! But these grants are pretty close.',
  'help': "That's what we're here for!",
  'nonprofit life': 'We see you. Coffee helps. Grants help more.',
  'drew': "Oh hey, that's the person who built this!",
  'yukelson': 'The creator sends their regards!',
  'the answer': "42. But also, try searching for 'education'.",
}

interface HeroSectionProps {
  opportunityCount: number
  /** Already formatted, e.g. "December 29". */
  lastChecked: string | null
}

export function HeroSection({ opportunityCount, lastChecked }: HeroSectionProps) {
  const [query, setQuery] = useState('')
  const [secretMessage, setSecretMessage] = useState<string | null>(null)
  const router = useRouter()

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    const results = q ? `/search?q=${encodeURIComponent(q)}` : '/search'
    const egg = SEARCH_EGGS[q.toLowerCase()]
    if (egg) {
      setSecretMessage(egg)
      setTimeout(() => router.push(results), 2000)
      return
    }
    router.push(results)
  }

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-b from-background to-hero-sky">
      <div className="page pb-44 pt-16 sm:pb-52 sm:pt-24">
        <h1 className="max-w-3xl text-balance font-serif text-[2.75rem] font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl">
          Find a grant for your nonprofit
        </h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-foreground/80">
          {opportunityCount > 0 ? `${opportunityCount} open grants` : 'Open grants'}, checked every day. Free, with no
          account to set up.
        </p>

        <form onSubmit={handleSearch} role="search" className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search aria-hidden className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <label htmlFor="search-input" className="sr-only">Search grants</label>
            <input
              id="search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try “education” or “farm”"
              className="field h-14 pl-12 text-lg"
            />
          </div>
          <Button type="submit" className="h-14 px-8 text-lg">Search</Button>
        </form>
        <p aria-live="polite" className="mt-3 min-h-6 text-sm text-foreground/75">
          {secretMessage ?? (lastChecked && `Last checked ${lastChecked}`)}
        </p>
      </div>
      <Hills />
    </section>
  )
}

/** Layered hills along the bottom edge, fading into the page. */
function Hills() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 220"
      preserveAspectRatio="none"
      className="absolute inset-x-0 bottom-0 -z-10 h-40 w-full sm:h-52"
    >
      <path className="fill-hill-1" d="M0 120C180 60 330 40 520 84s330 50 520 4 290-52 400-26v158H0Z" />
      <path className="fill-hill-2" d="M0 150c160-22 300 6 470 22s300-52 500-60 330 40 470 22v86H0Z" />
      <path className="fill-hill-3" d="M0 196c220-34 420-16 640-4s420-34 800-22v50H0Z" />
    </svg>
  )
}
