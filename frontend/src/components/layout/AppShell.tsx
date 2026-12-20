import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Outlet, useLocation } from "react-router"
import { CommandPalette } from "@/components/layout/CommandPalette"
import { Sidebar } from "@/components/layout/Sidebar"
import { TopBar } from "@/components/layout/TopBar"
import { pageFade } from "@/lib/motion"
import { pageInfo } from "@/lib/nav"

export function AppShell() {
  const { pathname } = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const page = pageInfo(pathname)

  useEffect(() => {
    document.title = `${page.title} | CanopyIQ`
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [page.title, pathname])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-overlay px-4 py-2 text-sm text-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col border-line md:border-l">
        <TopBar page={page} onSearch={() => setSearchOpen(true)} />
        <motion.main
          key={pathname}
          id="main"
          tabIndex={-1}
          variants={pageFade}
          initial="hidden"
          animate="visible"
          className="flex flex-1 flex-col p-4 outline-none md:p-6"
        >
          <Outlet />
        </motion.main>
      </div>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
