'use client'

import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger,
} from '@/components/ui/sheet'
import { FilterPanel } from './filter-panel'

export function FilterMobile({ resultCount }: { resultCount: number }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="lg" className="lg:hidden">
          <SlidersHorizontal />
          Filters
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(22rem,90vw)] gap-0">
        <SheetHeader>
          <SheetTitle className="font-serif text-2xl">Filters</SheetTitle>
          <SheetDescription className="sr-only">Narrow down the list of grants</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <FilterPanel />
        </div>
        <SheetFooter className="border-t border-border">
          <SheetClose asChild>
            <Button size="lg">Show {resultCount} {resultCount === 1 ? 'grant' : 'grants'}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
