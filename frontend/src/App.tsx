import { lazy, Suspense } from "react"
import { Route, Routes } from "react-router"
import { AppShell } from "@/components/layout/AppShell"
import { About } from "@/pages/About"
import { Analyze } from "@/pages/Analyze"
import { Clusters } from "@/pages/Clusters"
import { NotFound } from "@/pages/NotFound"
import { ObservationDetail } from "@/pages/ObservationDetail"
import { Observations } from "@/pages/Observations"
import { Overview } from "@/pages/Overview"
import { Performance } from "@/pages/Performance"
import { Queue } from "@/pages/Queue"

const Styleguide = lazy(() => import("@/pages/Styleguide").then(({ Styleguide }) => ({ default: Styleguide })))

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Overview />} />
        <Route path="analyze" element={<Analyze />} />
        <Route path="observations" element={<Observations />} />
        <Route path="observations/:id" element={<ObservationDetail />} />
        <Route path="clusters" element={<Clusters />} />
        <Route path="queue" element={<Queue />} />
        <Route path="performance" element={<Performance />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="styleguide"
        element={
          <Suspense>
            <Styleguide />
          </Suspense>
        }
      />
    </Routes>
  )
}
