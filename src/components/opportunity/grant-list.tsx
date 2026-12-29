import Link from 'next/link'
import { EmailGrantButton } from './email-grant'
import { cn, daysUntil, deadlineLabel, formatAmountRange, formatDate, funderLabel, hasSetDeadline, opensLater } from '@/lib/utils'
import type { OpportunityListItem } from '@/types/opportunity'

interface GrantListProps {
  grants: OpportunityListItem[]
  /** How well each grant suits the visitor's organization profile, by grant id. */
  fitLabels?: Map<string, string>
}

export function GrantList({ grants, fitLabels }: GrantListProps) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {grants.map((grant) => (
        <GrantRow key={grant.id} grant={grant} fitLabel={fitLabels?.get(grant.id)} />
      ))}
    </ul>
  )
}

function GrantRow({ grant, fitLabel }: { grant: OpportunityListItem; fitLabel?: string }) {
  const amount = formatAmountRange(grant.amount_min, grant.amount_max, grant.amount_exact, grant.amount_display)
  const nationwide = !grant.geo_scope_display || grant.geo_scope_display === 'United States'
  const byline = [funderLabel(grant), nationwide ? null : grant.geo_scope_display, fitLabel].filter(Boolean)

  return (
    // The title link covers the whole row; the email button sits above it
    <li className="group relative grid gap-x-10 gap-y-3 py-6 sm:grid-cols-[minmax(0,1fr)_10.5rem]">
      <div className="min-w-0">
        <h3 className="font-serif text-[1.3rem] font-semibold leading-snug text-foreground">
          <Link
            href={`/opportunity/${grant.slug}`}
            className="decoration-primary/40 underline-offset-4 after:absolute after:inset-0 group-hover:underline"
          >
            {grant.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">{byline.join(' \u00b7 ')}</p>
        {grant.summary && (
          <p className="mt-2.5 line-clamp-2 max-w-[65ch] text-[15px] leading-relaxed text-foreground/80">{grant.summary}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-5 text-[15px] sm:flex-col sm:items-start sm:justify-start sm:gap-y-1">
        <Deadline grant={grant} />
        <p className="text-foreground/80">{amount}</p>
        <div className="relative z-10 sm:mt-1.5">
          <EmailGrantButton slug={grant.slug} title={grant.title} hasDeadline={hasSetDeadline(grant)} />
        </div>
      </div>
    </li>
  )
}

function Deadline({ grant }: { grant: OpportunityListItem }) {
  const opens = opensLater(grant)
  const days = hasSetDeadline(grant) ? daysUntil(grant.deadline_date) : null

  return (
    <div className="flex basis-full flex-wrap items-baseline gap-x-2 sm:block sm:basis-auto">
      <p className="font-medium text-foreground">
        {days !== null && 'Due '}
        {deadlineLabel(grant)}
      </p>
      {opens ? (
        <p className="text-sm text-muted-foreground">Opens {formatDate(opens)}</p>
      ) : (
        days !== null && (
          <p className={cn('text-sm', days <= 14 ? 'font-medium text-urgent' : 'text-muted-foreground')}>
            {days <= 0 ? 'Due today' : days === 1 ? '1 day left' : `${days} days left`}
          </p>
        )
      )}
    </div>
  )
}
