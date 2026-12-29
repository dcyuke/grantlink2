import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How GrantLink collects, uses, and protects your data.',
}

export default function PrivacyPage() {
  return (
    <div className="page max-w-3xl py-16 md:py-24">
      <h1 className="mb-2 font-serif text-4xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mb-12 text-sm text-muted-foreground">Last updated: December 29, 2026</p>

      <div className="space-y-10 text-[15px] leading-relaxed text-foreground/90">
        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">The short version</h2>
          <p>
            GrantLink exists to help small nonprofits find funding, prove impact, and focus on what matters
            most. We don&apos;t sell your data, we don&apos;t run ads, and we don&apos;t share your information
            with third parties for marketing. Your data is yours.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">What we collect</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Emailing yourself a grant</strong> — You don&apos;t need an account. When you ask us to email you a
              grant, we use your address to send that one email. We don&apos;t save it to our database or add you to a list.
            </li>
            <li>
              <strong>Weekly emails</strong> — If you sign up for new grants by email, we store your email address and
              the cause you picked so we can send them.
            </li>
            <li>
              <strong>Your organization profile and readiness answers</strong> — These stay in your own browser. We
              don&apos;t receive them. Your browser also remembers the email address you last typed, so you don&apos;t
              have to retype it.
            </li>
            <li>
              <strong>Older accounts</strong> — GrantLink had accounts until December 2026. If you had one and want its
              data sent to you or deleted, email us.
            </li>
            <li>
              <strong>Opportunity submissions</strong> — If you submit a funding opportunity, we store the
              funder and opportunity details you provide.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Analytics</h2>
          <p className="mb-3">
            We use two analytics tools to understand how people use GrantLink so we can improve it:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Plausible Analytics</strong> — A privacy-friendly tool that counts pageviews and
              traffic sources without cookies or personal identifiers. No data is shared with advertisers.
            </li>
            <li>
              <strong>Google Analytics</strong> — Tracks pageviews, session duration, and general usage
              patterns. Google may set cookies and process data per their{' '}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                privacy policy
              </a>
              . We do not use Google Analytics to target ads or share data with third parties.
            </li>
          </ul>
          <p className="mt-3">
            We do not use advertising pixels, browser fingerprinting, or cross-site tracking for marketing purposes.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">How we use your data</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>To send you the grants and weekly emails you ask for</li>
            <li>To improve GrantLink (we may look at aggregate, anonymous usage patterns)</li>
          </ul>
          <p className="mt-3">
            We will <strong>never</strong> sell, rent, or share your personal data with advertisers,
            data brokers, or any third party for their own purposes.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Third-party services</h2>
          <p className="mb-3">We use a small number of services to operate GrantLink:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Supabase</strong> — Database. Your data is stored in a Supabase
              project we control. Supabase does not use your data for their own purposes.
            </li>
            <li>
              <strong>Resend</strong> — Email delivery. We send emails through Resend.
              They process your email address solely to deliver messages on our behalf.
            </li>
            <li>
              <strong>Vercel</strong> — Hosting. GrantLink is hosted on Vercel. They may process standard
              server logs (IP addresses, request timestamps) as part of infrastructure operations.
            </li>
            <li>
              <strong>Plausible Analytics</strong> — Cookie-free, privacy-friendly pageview analytics.
              No personal data is collected or shared.
            </li>
            <li>
              <strong>Google Analytics</strong> — Usage analytics. Google processes data per their own
              privacy policy. We use it only to understand how GrantLink is used, not for advertising.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Cookies</h2>
          <p>
            GrantLink itself sets no cookies. Google Analytics sets its own to understand general usage
            patterns. We do not use advertising
            cookies or sell cookie data to third parties.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Your rights</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Delete your data</strong> — Email us at the address below and we&apos;ll delete anything we hold
              about you.
            </li>
            <li>
              <strong>Unsubscribe</strong> — Every weekly email has an unsubscribe link. One click stops them.
            </li>
            <li>
              <strong>Export your data</strong> — Contact us at{' '}
              <a href="mailto:grantlinkfeedback@gmail.com" className="text-primary underline">
                grantlinkfeedback@gmail.com
              </a>{' '}
              and we&apos;ll provide a copy of your data.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Data retention</h2>
          <p>
            We keep your email address for the weekly emails until you unsubscribe. After that it&apos;s
            marked inactive and no longer used. Ask us and we&apos;ll delete it completely.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Changes to this policy</h2>
          <p>
            If we make meaningful changes to this policy, we&apos;ll update the date at the top.
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold text-foreground">Contact</h2>
          <p>
            Questions or concerns? Email us at{' '}
            <a href="mailto:grantlinkfeedback@gmail.com" className="text-primary underline">
              grantlinkfeedback@gmail.com
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  )
}
