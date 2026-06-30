import { Skeleton } from '@/components/ui/skeleton'

export default function BoardLoading() {
  return (
    <div className="flex gap-4 p-6">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex w-72 flex-col gap-3">
          <Skeleton className="h-6 w-24" />
          {Array.from({ length: 4 }).map((_, j) => (
            <Skeleton key={j} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  )
}
