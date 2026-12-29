import type { Metadata } from 'next'
import { SubmissionForm } from '@/components/submit/submission-form'

export const metadata: Metadata = {
  title: 'Submit a Funding Opportunity',
  description:
    'Are you a funder? Submit your grant, fellowship, or funding opportunity to reach nonprofits and social enterprises on GrantLink.',
}

export default function SubmitPage() {
  return (
    <div className="page pt-8 sm:pt-12">
      <div className="max-w-2xl">
        <h1 className="section-title sm:text-5xl">Suggest a grant</h1>
        <p className="mb-10 mt-3 text-lg leading-relaxed text-muted-foreground">
          Know of a grant that’s open to nonprofits? Send us the details. We check each one before it’s listed.
        </p>
        <SubmissionForm />
      </div>
    </div>
  )
}
