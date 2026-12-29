'use client'

import { useEffect, useId, useState } from 'react'
import { Check, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { getSavedEmail, saveEmail } from '@/lib/saved-email'

interface EmailGrantProps {
  slug: string
  hasDeadline: boolean
}

export function EmailGrantForm({ slug, hasDeadline }: EmailGrantProps) {
  const id = useId()
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')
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
      const response = await fetch('/api/email-grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, slug }),
      })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        throw new Error(body?.error)
      }
      saveEmail(email)
      setStatus('sent')
    } catch (err) {
      setError((err instanceof Error && err.message) || 'The email could not be sent. Please try again.')
      setStatus('idle')
    }
  }

  if (status === 'sent') {
    return (
      <p role="status" className="flex gap-2.5 text-[15px] leading-relaxed">
        <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />
        <span>
          Sent to <strong className="break-all font-medium">{email}</strong>.
          {hasDeadline && ' It includes a calendar file for the deadline.'}
        </span>
      </p>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <label htmlFor={id} className="sr-only">Your email address</label>
      <input
        id={id}
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@yournonprofit.org"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="field"
      />
      <Button type="submit" variant="outline" size="lg" className="w-full" disabled={status === 'sending'}>
        {status === 'sending' ? 'Sending\u2026' : 'Email me this grant'}
      </Button>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  )
}

/** The same form behind a small button, for lists of grants. */
export function EmailGrantButton({ title, ...props }: EmailGrantProps & { title: string }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Email me ${title}`}
          className="inline-flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          <Mail className="h-4 w-4" />
          Email me this
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="pr-6 text-left font-serif text-xl leading-snug">{title}</DialogTitle>
          <DialogDescription className="text-left">
            We’ll send you the details and the link to apply. One email, no mailing list.
          </DialogDescription>
        </DialogHeader>
        <EmailGrantForm {...props} />
      </DialogContent>
    </Dialog>
  )
}
