import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="page pb-10 pt-16 sm:pt-28">
      <h1 className="section-title sm:text-5xl">We can’t find that page</h1>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-muted-foreground">
        If you followed a link to a grant, it may have closed and been taken down.
      </p>
      <Button asChild size="lg" className="mt-8">
        <Link href="/search" prefetch={false}>Find open grants</Link>
      </Button>
    </div>
  )
}
