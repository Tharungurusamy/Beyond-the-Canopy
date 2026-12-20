import {
  AudioLines,
  Binoculars,
  Gauge,
  Info,
  LayoutDashboard,
  ListOrdered,
  Sparkles,
  type LucideIcon,
} from "lucide-react"
import { matchPath } from "react-router"

export type NavItem = { path: string; label: string; Icon: LucideIcon; /** Page title, where it differs from the label. */ title?: string }

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Monitor",
    items: [
      { path: "/", label: "Overview", Icon: LayoutDashboard },
      { path: "/observations", label: "Observations", Icon: Binoculars },
    ],
  },
  {
    group: "Discover",
    items: [
      { path: "/analyze", label: "Analyze", Icon: AudioLines },
      { path: "/clusters", label: "Unknown clusters", Icon: Sparkles },
      { path: "/queue", label: "Priority queue", Icon: ListOrdered },
    ],
  },
  {
    group: "Evaluate",
    items: [
      { path: "/performance", label: "Model", title: "Model performance", Icon: Gauge },
      { path: "/about", label: "About", Icon: Info },
    ],
  },
]

export const NAV_ITEMS = NAV.flatMap(({ items }) => items)

export type PageInfo = { title: string; group?: string; parent?: NavItem }

export function pageInfo(pathname: string): PageInfo {
  for (const { group, items } of NAV) {
    for (const item of items) {
      if (matchPath(item.path, pathname)) return { title: item.title ?? item.label, group }
      const child = item.path !== "/" && matchPath(`${item.path}/:id`, pathname)
      if (child && item.path === "/observations") return { title: child.params.id!, group, parent: item }
    }
  }
  return { title: "Page not found" }
}
