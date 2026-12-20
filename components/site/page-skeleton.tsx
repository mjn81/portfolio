import { px } from "@/components/site/home-sections"

/** Shown while a page's data loads: placeholder lines in the page's colours, no spinner. */
export default function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className={`${px} pb-24 pt-10`}>
      <div className="h-20 w-2/3 max-w-[560px] animate-pulse rounded-md bg-[var(--s-rule)]" />
      <div className="mt-8 h-6 w-1/2 max-w-[420px] animate-pulse rounded bg-[var(--s-rule)]" />
      <div className="mt-14 space-y-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-5 max-w-[640px] animate-pulse rounded bg-[var(--s-rule)]" style={{ width: `${90 - i * 15}%` }} />
        ))}
      </div>
    </div>
  )
}
