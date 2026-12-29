'use client'

import { useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'

interface ReminderToggleProps {
  opportunityId: string
  initialEnabled: boolean
}

export function ReminderToggle({ opportunityId, initialEnabled }: ReminderToggleProps) {
  const [enabled, setEnabled] = useState(initialEnabled)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function change(next: boolean) {
    setEnabled(next)
    setSaving(true)
    setFailed(false)
    try {
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId, action: 'remind', remindBeforeDeadline: next }),
      })
      if (!res.ok) throw new Error(`Status ${res.status}`)
    } catch {
      setEnabled(!next)
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-1 text-sm text-muted-foreground">
      <label className="flex cursor-pointer items-center gap-2">
        <Checkbox
          checked={enabled}
          disabled={saving}
          onCheckedChange={(checked) => change(checked === true)}
        />
        Email me 7 days and 1 day before the deadline
      </label>
      {failed && (
        <p role="alert" className="mt-1 text-red-600">
          Couldn&apos;t update the reminder. Please try again.
        </p>
      )}
    </div>
  )
}
