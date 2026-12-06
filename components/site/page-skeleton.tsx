import Navbar from "@/components/navbar"
import { Frame } from "@/components/site/frame"

/** Shown while a page's data loads: the frame and header lines, no spinner. */
export default function PageSkeleton() {
  return (
    <Frame>
      <Navbar />
      <div aria-busy="true" aria-label="Loading" className="grid-bg border-b px-5 pb-14 pt-20 sm:px-8">
        <div className="h-14 w-2/3 max-w-[560px] animate-pulse rounded-md bg-muted" />
        <div className="mt-6 h-5 w-1/2 max-w-[420px] animate-pulse rounded bg-muted" />
      </div>
      <div className="space-y-4 px-5 py-12 sm:px-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-5 max-w-[640px] animate-pulse rounded bg-muted" style={{ width: `${90 - i * 15}%` }} />
        ))}
      </div>
    </Frame>
  )
}
