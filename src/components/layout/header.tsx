'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/search', label: 'Find grants' },
  { href: '/partners', label: 'Company funders' },
  { href: '/readiness', label: 'Are you ready to apply?' },
  { href: '/about', label: 'About' },
]

export function Header() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  const link = (item: (typeof NAV)[number], className: string) => (
    <Link
      key={item.href}
      href={item.href}
      prefetch={item.href === '/search' ? false : undefined}
      aria-current={pathname === item.href ? 'page' : undefined}
      onClick={() => setOpen(false)}
      className={cn('font-medium transition-colors', className, pathname === item.href ? 'text-primary' : 'text-foreground/75 hover:text-foreground')}
    >
      {item.label}
    </Link>
  )

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="page flex h-16 items-center justify-between">
        <Link href="/" className="font-serif text-[1.6rem] font-bold tracking-tight">
          Grant<span className="text-primary">Link</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV.map((item) => link(item, 'text-[15px]'))}
        </nav>

        <button
          type="button"
          className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-md md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Main" className="border-t border-border md:hidden">
          <div className="page flex flex-col py-2">{NAV.map((item) => link(item, 'py-3 text-lg'))}</div>
        </nav>
      )}
    </header>
  )
}
