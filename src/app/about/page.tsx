import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export const metadata: Metadata = {
  title: 'About',
  description: 'GrantLink is a free grant search for small and mid-sized nonprofits. No account needed.',
}

export default function AboutPage() {
  return (
    <div className="page max-w-3xl pt-12 sm:pt-20">
      <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">About GrantLink</h1>
      <p className="mt-5 text-xl leading-relaxed text-foreground/85">
        Free grant search for small and mid-sized nonprofits.
      </p>

      <section className="prose-block mt-12">
        <h2>How the list is kept</h2>
        <ul>
          <li>
            <strong className="font-medium">Federal grants</strong> come straight from Grants.gov. Every night we re-read each one
            and remove any that were withdrawn or closed.
          </li>
          <li>
            <strong className="font-medium">Foundation and company grants</strong> are read by hand on the funder’s own website
            before they’re added. Every night we check that the page still shows the same dates, and take the grant down if it doesn’t.
          </li>
        </ul>
        <p>We leave out programs that are by invitation only. Still, always check with the funder before you apply.</p>
      </section>

      <section className="prose-block mt-12">
        <h2>
          A note from{' '}
          <a href="https://www.linkedin.com/in/drewyukelson/" target="_blank" rel="noopener noreferrer" className="text-link">
            Drew Yukelson
          </a>
        </h2>
        <p>
          Stretching every dollar has always defined nonprofit work, but demonstrating effectiveness and securing funding is now
          more critical than ever.
        </p>
        <p>
          Small and mid-sized nonprofits often have a deep understanding of the challenges they address, but not always the budget
          or bandwidth to maximize their impact. GrantLink is here to help even the smallest teams find funding.
        </p>
      </section>

      <section className="prose-block mt-12">
        <h2>Get in touch</h2>
        <p>
          Questions, corrections or a grant we’re missing? Write to{' '}
          <a href="mailto:grantlinkfeedback@gmail.com" className="text-link">grantlinkfeedback@gmail.com</a>.
        </p>
      </section>

      <Button asChild size="lg" className="mt-12">
        <Link href="/search" prefetch={false}>Find grants</Link>
      </Button>
    </div>
  )
}
