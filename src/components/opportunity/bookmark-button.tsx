'use client'

import { useState, useEffect, useCallback } from 'react'
import { Bookmark } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'

interface BookmarkButtonProps {
  opportunityId: string
  className?: string
  /** Full-width button with a text label, for the grant page */
  labeled?: boolean
  /** Saving turns on deadline reminder emails, so say so when there is a deadline */
  hasDeadline?: boolean
}

// Global cache of saved IDs to avoid redundant fetches
let savedIdsCache: Set<string> | null = null
let fetchPromise: Promise<void> | null = null

async function fetchSavedIds(): Promise<Set<string>> {
  if (savedIdsCache) return savedIdsCache

  if (!fetchPromise) {
    // Reads the session from the browser, so signed-out visitors (almost
    // everyone) never trigger a server call just to show an empty bookmark.
    fetchPromise = createClient()
      .auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!session) return new Set<string>()
        const res = await fetch('/api/saved')
        const data = await res.json()
        return new Set<string>(
          (data.saved ?? []).map((s: { opportunity_id: string }) => s.opportunity_id)
        )
      })
      .then((ids) => {
        savedIdsCache = ids
      })
      .catch(() => {
        savedIdsCache = new Set()
      })
      .finally(() => {
        fetchPromise = null
      })
  }

  await fetchPromise
  return savedIdsCache ?? new Set()
}

function invalidateCache() {
  savedIdsCache = null
}

export function BookmarkButton({ opportunityId, className, labeled, hasDeadline }: BookmarkButtonProps) {
  const [isSaved, setIsSaved] = useState(false)
  const [justSaved, setJustSaved] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchSavedIds().then((ids) => {
      setIsSaved(ids.has(opportunityId))
    })
  }, [opportunityId])

  const toggle = useCallback(
    async (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setLoading(true)

      const action = isSaved ? 'unsave' : 'save'

      try {
        const res = await fetch('/api/saved', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ opportunityId, action }),
        })

        if (res.status === 401) {
          // Not logged in — redirect to login
          const returnTo = window.location.pathname + window.location.search
          window.location.href = `/login?redirect=${encodeURIComponent(returnTo)}`
          return
        }

        if (!res.ok) return

        const data = await res.json()
        setIsSaved(data.saved)
        setJustSaved(data.saved)
        invalidateCache()
      } catch {
        // Silently fail
      } finally {
        setLoading(false)
      }
    },
    [isSaved, opportunityId]
  )

  if (labeled) {
    return (
      <div className={className}>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={toggle}
          disabled={loading}
          aria-pressed={isSaved}
          className="w-full"
        >
          <Bookmark className={cn('mr-2 h-4 w-4', isSaved && 'fill-current text-amber-600')} />
          {isSaved ? 'Saved' : 'Save Grant'}
        </Button>
        {justSaved && hasDeadline && (
          <p role="status" className="mt-2 text-center text-xs text-muted-foreground">
            We&apos;ll email you before the deadline. Change this in{' '}
            <a href="/dashboard/saved" className="underline">
              Saved Grants
            </a>
            .
          </p>
        )}
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      aria-label={isSaved ? 'Remove bookmark' : 'Save grant'}
      className={cn(
        'flex h-8 w-8 items-center justify-center rounded-lg transition-all',
        isSaved
          ? 'bg-amber-100 text-amber-600 hover:bg-amber-200'
          : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground',
        loading && 'opacity-50',
        className
      )}
    >
      <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
    </button>
  )
}
