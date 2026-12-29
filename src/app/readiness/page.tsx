import type { Metadata } from 'next'
import { ReadinessQuiz } from './readiness-quiz'

export const metadata: Metadata = {
  title: 'Grant Readiness Self-Assessment',
  description:
    'Find out if your small or mid-sized nonprofit is ready to apply for grants. This self-assessment helps lean teams identify strengths and areas to strengthen before applying.',
  openGraph: {
    title: 'Grant Readiness Self-Assessment | GrantLink',
    description:
      'Find out if your small or mid-sized nonprofit is ready to apply for grants.',
    url: 'https://grantlink.org/readiness',
  },
}

export default function ReadinessPage() {
  return (
    <div className="page pt-8 sm:pt-12">
      <div className="max-w-2xl">
        <h1 className="section-title sm:text-5xl">Are you ready to apply?</h1>
        <p className="mb-10 mt-3 text-lg leading-relaxed text-muted-foreground">
          Twelve quick questions. At the end you’ll see what’s in place and what to work on before your first application.
        </p>
        <ReadinessQuiz />
      </div>
    </div>
  )
}
