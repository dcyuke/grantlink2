import Link from 'next/link'

const LINKS = [
  { href: '/search', label: 'Find grants' },
  { href: '/partners', label: 'Company funders' },
  { href: '/readiness', label: 'Are you ready to apply?' },
  { href: '/organization', label: 'Organization profile' },
  { href: '/submit', label: 'Suggest a grant' },
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy' },
]

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="page flex flex-col gap-8 py-12 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <p className="font-serif text-xl font-bold tracking-tight">
            Grant<span className="text-primary">Link</span>
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            Free grant search for small and mid-sized nonprofits.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-12 gap-y-3 text-[15px] sm:grid-cols-3">
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="text-foreground/75 underline-offset-4 hover:text-foreground hover:underline"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="mailto:grantlinkfeedback@gmail.com"
            className="text-foreground/75 underline-offset-4 hover:text-foreground hover:underline"
          >
            Send feedback
          </a>
        </nav>
      </div>
    </footer>
  )
}
