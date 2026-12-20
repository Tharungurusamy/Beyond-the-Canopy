import { Link, useLocation } from "react-router"
import type { Observation } from "@/api/types"
import { NumText } from "@/components/shared/NumText"
import { OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { formatAgo } from "@/lib/format"
import { headline } from "@/lib/reasoning"

export function RecentList({ observations, now }: { observations: Observation[]; now: number }) {
  const { search } = useLocation()
  return (
    <ul className="-mx-4 -mb-4 divide-y divide-line border-t border-line sm:-mx-5 sm:-mb-5">
      {observations.map((observation) => {
        const { id, fused, site, timestamp, field_scientist } = observation
        return (
          // The link covers the whole row.
          <li
            key={id}
            className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-sm transition-colors duration-150 ease-out last:rounded-b-card hover:bg-raised active:bg-overlay sm:px-5 lg:grid-cols-[10.5rem_minmax(0,1fr)_4rem_4.5rem_8.5rem] lg:py-2.5"
          >
            <Link
              to={{ pathname: `/observations/${id}`, search }}
              className="focus-ring truncate font-medium text-ink hover:text-ink active:text-ink-secondary after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-moss lg:order-2"
            >
              <NumText>{headline(observation)}</NumText>
            </Link>
            <span className="flex gap-3 text-ink-secondary lg:order-3 lg:contents">
              <span className="lg:order-3">
                <NumText>{site.name}</NumText>
              </span>
              <time dateTime={timestamp} className="num lg:order-4 lg:text-right">
                {formatAgo(timestamp, now)}
              </time>
            </span>
            <OutcomeBadge outcome={fused.outcome} className="lg:order-1" />
            <PriorityPill priority={field_scientist.priority} className="justify-self-end lg:order-5" />
          </li>
        )
      })}
    </ul>
  )
}
