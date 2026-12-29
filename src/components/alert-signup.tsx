'use client'

import { useEffect, useId, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FOCUS_AREAS } from '@/lib/constants'
import { getSavedEmail, saveEmail } from '@/lib/saved-email'

/** Sign up for the weekly email of new grants. */
export function AlertSignup({ focusArea = '' }: { focusArea?: string }) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [area, setArea] = useState(focusArea)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [error, setError] = useState('')

  useEffect(() => {
    // Browser storage isn't there when the page is built, so fill this in after
    setEmail((typed) => typed || getSavedEmail())
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, focusAreas: area ? [area] : [] }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error)
      }
      saveEmail(email)
      setStatus('done')
    } catch (err) {
      setError((err instanceof Error && err.message) || 'That didn\u2019t work. Please try again.')
      setStatus('idle')
    }
  }

  return (
    <section className="rounded-2xl bg-secondary px-6 py-10 sm:px-10">
      <div className="grid items-center gap-x-12 gap-y-6 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-foreground sm:text-[1.75rem]">New grants, every Monday</h2>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-foreground/80">
            One short email with the week’s new grants and their deadlines. Unsubscribe any time.
          </p>
        </div>

        {status === 'done' ? (
          <p role="status" className="flex gap-2.5 text-base">
            <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
            <span>
              You’re signed up. We’ll write to <strong className="break-all font-medium">{email}</strong>.
            </span>
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-email`} className="mb-1.5 block text-sm font-medium">Email</label>
              <input
                id={`${id}-email`}
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yournonprofit.org"
                className="field"
              />
            </div>
            <div>
              <label htmlFor={`${id}-area`} className="mb-1.5 block text-sm font-medium">Send me grants for</label>
              <select id={`${id}-area`} value={area} onChange={(e) => setArea(e.target.value)} className="field">
                <option value="">All causes</option>
                {FOCUS_AREAS.map((option) => (
                  <option key={option.slug} value={option.slug}>{option.name}</option>
                ))}
              </select>
            </div>
            <Button type="submit" size="lg" className="sm:col-span-2" disabled={status === 'sending'}>
              {status === 'sending' ? 'Signing up\u2026' : 'Sign up'}
            </Button>
            {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
          </form>
        )}
      </div>
    </section>
  )
}
