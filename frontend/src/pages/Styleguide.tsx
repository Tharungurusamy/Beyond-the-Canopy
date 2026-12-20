import { useState, type ReactNode } from "react"
import { cn } from "cn"
import { motion } from "framer-motion"
import { ArrowUpRight, AudioLines, Camera, MapPin, Play, Upload } from "lucide-react"
import type { Outcome } from "@/api/types"
import { Logo } from "@/components/layout/Logo"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { ConfidenceBand } from "@/components/shared/ConfidenceBand"
import { EvidenceDrawer, EvidenceSection } from "@/components/shared/EvidenceDrawer"
import { OUTCOMES, OutcomeBadge } from "@/components/shared/OutcomeBadge"
import { PriorityPill } from "@/components/shared/PriorityPill"
import { SpectrogramSkeleton } from "@/components/shared/SpectrogramSkeleton"
import { EmptyState, ErrorState } from "@/components/shared/states"
import { HourlyChart, SiteChart } from "@/components/styleguide/charts"
import { SpectrogramPlate } from "@/components/styleguide/SpectrogramPlate"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { toastWithUndo } from "@/components/ui/sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { pageFade } from "@/lib/motion"
import { tokenValue, useTheme } from "@/lib/theme"

const SECTIONS = [
  ["colour", "Colour"],
  ["type", "Type"],
  ["shape", "Shape and motion"],
  ["buttons", "Buttons"],
  ["cards", "Cards"],
  ["labels", "Badges and bands"],
  ["tooltip", "Tooltip and tabs"],
  ["drawer", "Evidence drawer"],
  ["states", "Loading, empty, error"],
  ["toast", "Toast"],
  ["charts", "Charts"],
] as const

type SectionId = (typeof SECTIONS)[number][0]

function Section({ id, intro, children }: { id: SectionId; intro: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line py-12 lg:py-16">
      <h2 className="text-2xl text-ink">{SECTIONS.find(([key]) => key === id)?.[1]}</h2>
      <p className="mt-2 mb-8 max-w-160 text-base text-ink-secondary">{intro}</p>
      <div className="grid gap-10">{children}</div>
    </section>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h3 className="section-label mb-4">{title}</h3>
      {children}
    </div>
  )
}

const Num = ({ children }: { children: ReactNode }) => <span className="num">{children}</span>

function Swatch({ token, label, use }: { token: string; label: string; use?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="size-12 shrink-0 rounded-control border border-line-hover"
        style={{ background: `var(--${token})` }}
      />
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="num text-xs break-words text-ink-secondary">{tokenValue(token)}</p>
        {use && <p className="text-xs text-ink-secondary">{use}</p>}
      </div>
    </div>
  )
}

const swatchGrid = "grid gap-5 sm:grid-cols-2 xl:grid-cols-4"

function Ramp({ name }: { name: "magma" | "viridis" }) {
  const stops = Array.from({ length: 9 }, (_, i) => `var(--${name}-${i})`)
  return (
    <div>
      <div
        className="h-12 rounded-control"
        style={{ background: `linear-gradient(to right, ${stops.join(", ")})` }}
      />
      <div className="mt-2 flex justify-between text-xs text-ink-secondary">
        <span>Quiet</span>
        <span className="font-medium text-ink capitalize">{name}</span>
        <span>Loud</span>
      </div>
    </div>
  )
}

function Colour() {
  useTheme() // Re-read token values when the theme changes.
  return (
    <Section
      id="colour"
      intro="Surfaces stay close together so the data carries the contrast. Colour always means an outcome, a cluster or a measurement, and moss is kept for actions, focus and the logo."
    >
      <Group title="Surfaces">
        <div className={swatchGrid}>
          <Swatch token="canvas" label="Canvas" use="Page background" />
          <Swatch token="surface" label="Surface" use="Cards and drawers" />
          <Swatch token="raised" label="Raised" use="Controls, hovered cards" />
          <Swatch token="overlay" label="Overlay" use="Badges, hovered controls" />
          <Swatch token="line" label="Line" use="Borders at rest" />
          <Swatch token="line-hover" label="Line hover" use="Borders on hover" />
          <Swatch token="edge" label="Edge" use="Top highlight on layers" />
          <Swatch token="scrim" label="Scrim" use="Behind the drawer" />
        </div>
      </Group>
      <Group title="Text and brand">
        <div className={swatchGrid}>
          <Swatch token="ink" label="Ink" use="Primary text" />
          <Swatch token="ink-secondary" label="Ink secondary" use="Small text and labels" />
          <Swatch token="ink-muted" label="Ink muted" use="Disabled and decoration" />
          <Swatch token="moss" label="Moss" use="Primary actions, focus, logo" />
          <Swatch token="moss-hover" label="Moss hover" use="Primary action, hovered" />
          <Swatch token="moss-active" label="Moss active" use="Primary action, pressed" />
          <Swatch token="on-moss" label="On moss" use="Text on primary actions" />
          <Swatch token="glass" label="Glass" use="Tooltips, in both themes" />
        </div>
      </Group>
      <Group title="Outcomes">
        <div className={swatchGrid}>
          {Object.values(OUTCOMES).map(({ token, label }) => (
            <Swatch key={token} token={token} label={label} />
          ))}
        </div>
      </Group>
      <Group title="Clusters">
        <div className={swatchGrid}>
          <Swatch token="cluster-1" label="Cluster one" />
          <Swatch token="cluster-2" label="Cluster two" />
          <Swatch token="cluster-3" label="Cluster three" />
        </div>
      </Group>
      <Group title="Data ramps">
        <div className="grid gap-6 md:grid-cols-2">
          <Ramp name="magma" />
          <Ramp name="viridis" />
        </div>
      </Group>
    </Section>
  )
}

const TYPE_SCALE = [
  ["text-3xl", "44 / 48", "Shola at first light"],
  ["text-2xl", "28 / 36", "Unknown clusters"],
  ["text-xl", "20 / 28", "Nilgiri Laughingthrush"],
  ["text-lg", "16 / 24", "Why this label"],
  ["text-base", "14 / 24", "The call matches recordings from the same altitude and season."],
  ["text-sm", "13 / 20", "Recorded in montane shola forest during light rain."],
  ["text-xs", "12 / 16", "Reviewed by the field team"],
] as const

function Type() {
  return (
    <Section
      id="type"
      intro="Inter for words, JetBrains Mono with tabular figures for every number, so values line up down a column."
    >
      <div className="divide-y divide-line">
        {TYPE_SCALE.map(([size, spec, sample], i) => (
          <div key={size} className="flex flex-col gap-1 py-4 md:flex-row md:items-baseline md:gap-8">
            <span className="num w-20 shrink-0 text-xs text-ink-secondary">{spec}</span>
            <span className={cn(size, "min-w-0 text-ink", i < 4 && "font-semibold tracking-[-0.02em]")}>{sample}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-10 md:grid-cols-3">
        <Group title="Section label">
          <p className="text-sm text-ink-secondary">
            <Num>11px</Num> uppercase, tracked <Num>0.08em</Num>, always in ink secondary.
          </p>
        </Group>
        <Group title="Species name">
          <p className="text-lg font-semibold tracking-[-0.02em] text-ink">Nilgiri Laughingthrush</p>
          <p className="text-sm text-ink-secondary italic">Montecincla cachinnans</p>
        </Group>
        <Group title="Numbers">
          <dl className="num grid grid-cols-[auto_auto] justify-start gap-x-6 text-base text-ink">
            <dt>05:42:00</dt>
            <dd className="text-right">2,100 m</dd>
            <dt>11:17:36</dt>
            <dd className="text-right">980 m</dd>
          </dl>
        </Group>
      </div>
    </Section>
  )
}

function Shape() {
  const [run, setRun] = useState(0)
  return (
    <Section
      id="shape"
      intro="A four-pixel grid, two main radii and a one-pixel highlight on each layer. Depth comes from the surface steps, not from shadows."
    >
      <div className="grid gap-10 md:grid-cols-2">
        <Group title="Spacing">
          <div className="flex items-end gap-4">
            {[4, 8, 12, 16, 20, 24, 32, 48].map((px) => (
              <div key={px} className="flex flex-col items-center gap-2">
                <span aria-hidden className="w-2 bg-ink-secondary" style={{ height: px }} />
                <span className="num text-xs text-ink-secondary">{px}</span>
              </div>
            ))}
          </div>
        </Group>
        <Group title="Radius">
          <div className="flex flex-wrap gap-5">
            {(
              [
                ["Tag", 6, "rounded-tag"],
                ["Control", 8, "rounded-control"],
                ["Card", 12, "rounded-card"],
              ] as const
            ).map(([name, px, radius]) => (
              <div key={name}>
                <div className={cn("size-16 border border-line-hover bg-raised shadow-edge", radius)} />
                <p className="mt-2 text-xs text-ink-secondary">
                  {name} <Num>{px}</Num>
                </p>
              </div>
            ))}
          </div>
        </Group>
        <Group title="Layers">
          <div className="rounded-card border border-line bg-canvas p-4">
            <p className="text-xs text-ink-secondary">Canvas</p>
            <div className="mt-3 rounded-card border border-line bg-surface p-4 shadow-edge">
              <p className="text-xs text-ink-secondary">Surface</p>
              <div className="mt-3 rounded-control border border-line bg-raised p-4 shadow-edge">
                <p className="text-xs text-ink-secondary">Raised</p>
                <div className="mt-3 rounded-control border border-line-hover bg-overlay p-4 shadow-overlay">
                  <p className="text-xs text-ink-secondary">Overlay</p>
                </div>
              </div>
            </div>
          </div>
        </Group>
        <Group title="Motion">
          <p className="mb-4 text-sm text-ink-secondary">
            <Num>150</Num> to <Num>250 ms</Num>, ease-out. Cards follow each other by <Num>40 ms</Num> and rise{" "}
            <Num>4px</Num>. Reduced motion removes the movement.
          </p>
          <div key={run} className="stagger-in mb-4 grid grid-cols-4 gap-3">
            {["Audio", "Image", "Range", "Season"].map((name) => (
              <div
                key={name}
                className="rounded-control border border-line bg-raised py-4 text-center text-xs text-ink-secondary shadow-edge"
              >
                {name}
              </div>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRun(run + 1)}>
            <Play />
            Replay stagger
          </Button>
        </Group>
      </div>
    </Section>
  )
}

function Buttons() {
  return (
    <Section
      id="buttons"
      intro="One primary action per view. Hover, press and tab through these to see each state. On touch screens every button grows to a comfortable target."
    >
      <div className="grid gap-10 md:grid-cols-2">
        <Group title="Variants">
          <div className="flex flex-wrap gap-3">
            <Button>Analyze recording</Button>
            <Button variant="secondary">Export evidence</Button>
            <Button variant="ghost">Skip</Button>
          </div>
        </Group>
        <Group title="Disabled">
          <div className="flex flex-wrap gap-3">
            <Button disabled>Analyze recording</Button>
            <Button variant="secondary" disabled>
              Export evidence
            </Button>
            <Button variant="ghost" disabled>
              Skip
            </Button>
          </div>
        </Group>
        <Group title="Sizes">
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button>Medium</Button>
            <Button size="lg">Large</Button>
          </div>
        </Group>
        <Group title="With an icon">
          <div className="flex flex-wrap items-center gap-3">
            <Button>
              <Upload />
              Upload audio
            </Button>
            <Button variant="secondary">
              <Camera />
              Add photo
            </Button>
            <Button variant="secondary" size="icon" aria-label="Play recording">
              <Play />
            </Button>
          </div>
        </Group>
      </div>
    </Section>
  )
}

function Cards() {
  return (
    <Section id="cards" intro="A card groups one idea. Make it interactive only when the whole card leads somewhere.">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Field Scientist</CardTitle>
            <CardDescription>Plain-language reasoning for this label</CardDescription>
          </CardHeader>
          <p className="text-base text-ink">
            The falling, laughing phrase fits this species, and the site sits inside its known range and altitude.
          </p>
          <CardFooter>
            <Button size="sm">Confirm label</Button>
            <Button size="sm" variant="ghost">
              Flag for review
            </Button>
          </CardFooter>
        </Card>
        <Card interactive asChild>
          <a href="#drawer">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-lg font-semibold tracking-[-0.02em] text-ink">Nilgiri Laughingthrush</p>
                <p className="text-sm text-ink-secondary italic">Montecincla cachinnans</p>
              </div>
              <ArrowUpRight aria-hidden className="size-4 shrink-0 text-ink-secondary" />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <OutcomeBadge outcome="known" />
              <Badge variant="outline">
                <MapPin aria-hidden />
                Site <Num>3</Num>
              </Badge>
            </div>
            <p className="mt-5 text-sm text-ink-secondary">
              Interactive card. Recorded at <Num>05:42</Num>, <Num>2,100 m</Num>.
            </p>
          </a>
        </Card>
      </div>
    </Section>
  )
}

function Labels() {
  return (
    <Section
      id="labels"
      intro="Outcomes pair an icon with words, so they read without colour. Confidence and priority stay neutral so they are never mistaken for an outcome."
    >
      <Group title="Outcome">
        <div className="flex flex-wrap gap-3">
          {(Object.keys(OUTCOMES) as Outcome[]).map((outcome) => (
            <OutcomeBadge key={outcome} outcome={outcome} />
          ))}
        </div>
      </Group>
      <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-3">
        <Group title="Confidence">
          <div className="-ml-1.5 flex flex-wrap gap-3">
            <ConfidenceBand value={0.91} />
            <ConfidenceBand value={0.79} />
            <ConfidenceBand value={0.42} />
          </div>
          <p className="mt-3 text-sm text-ink-secondary">Hover, focus or tap for the exact number.</p>
        </Group>
        <Group title="Priority">
          <div className="flex flex-wrap gap-3">
            <PriorityPill priority="high" />
            <PriorityPill priority="medium" />
            <PriorityPill priority="low" />
          </div>
        </Group>
        <Group title="Badge">
          <div className="flex flex-wrap gap-3">
            <Badge>Unreviewed</Badge>
            <Badge variant="outline">Light rain</Badge>
            <Badge variant="outline">
              <AudioLines aria-hidden />
              <Num>32 kHz</Num>
            </Badge>
          </div>
        </Group>
      </div>
    </Section>
  )
}

function TooltipAndTabs() {
  return (
    <Section id="tooltip" intro="Tooltips are dark glass in both themes. Tabs switch between views of the same observation.">
      <div className="grid gap-10 md:grid-cols-2">
        <Group title="Tooltip">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="secondary">Novelty distance</Button>
            </TooltipTrigger>
            <TooltipContent>
              <Num>0.31</Num> from the nearest known call. Above <Num>0.60</Num> counts as unknown.
            </TooltipContent>
          </Tooltip>
        </Group>
        <Group title="Tabs">
          <Tabs defaultValue="audio">
            <TabsList aria-label="Evidence type">
              <TabsTrigger value="audio">
                <AudioLines aria-hidden />
                Audio
              </TabsTrigger>
              <TabsTrigger value="image">
                <Camera aria-hidden />
                Image
              </TabsTrigger>
              <TabsTrigger value="habitat">Habitat</TabsTrigger>
              <TabsTrigger value="video" disabled>
                Video
              </TabsTrigger>
            </TabsList>
            <TabsContent value="audio" className="text-sm text-ink-secondary">
              The strongest match sits between <Num>1.2</Num> and <Num>2.4</Num> seconds.
            </TabsContent>
            <TabsContent value="image" className="text-sm text-ink-secondary">
              The photo is sharp and shows the same species.
            </TabsContent>
            <TabsContent value="habitat" className="text-sm text-ink-secondary">
              Montane shola forest at <Num>2,100 m</Num>.
            </TabsContent>
          </Tabs>
        </Group>
      </div>
    </Section>
  )
}

function Drawer() {
  return (
    <Section
      id="drawer"
      intro="Evidence opens beside the page, so the list you came from stays in view. On a phone it fills the screen."
    >
      <EvidenceDrawer
        trigger={<Button className="justify-self-start">Open evidence</Button>}
        commonName="Nilgiri Laughingthrush"
        scientificName="Montecincla cachinnans"
        outcome="known"
        confidence={0.79}
        footer={
          <>
            <Button className="flex-1">Confirm label</Button>
            <Button variant="secondary">Flag for review</Button>
          </>
        }
      >
        <EvidenceSection title="Where and when">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-secondary">Site</dt>
            <dd className="text-right text-ink">
              Site <Num>3</Num>
            </dd>
            <dt className="text-ink-secondary">Recorded</dt>
            <dd className="num text-right text-ink">2026-12-19 05:42</dd>
            <dt className="text-ink-secondary">Altitude</dt>
            <dd className="num text-right text-ink">2,100 m</dd>
            <dt className="text-ink-secondary">Habitat</dt>
            <dd className="text-right text-ink">Montane shola forest</dd>
          </dl>
        </EvidenceSection>
        <EvidenceSection title="Field Scientist">
          <p className="text-base text-ink">
            The falling, laughing phrase fits this species, and the site sits inside its known range and altitude. The
            photo agrees with the audio.
          </p>
        </EvidenceSection>
        <EvidenceSection title="Priority">
          <PriorityPill priority="low" />
        </EvidenceSection>
      </EvidenceDrawer>
    </Section>
  )
}

function States() {
  const [failed, setFailed] = useState(true)
  return (
    <Section
      id="states"
      intro="Every data view has all three. Empty and error states say what happened and what to do next."
    >
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card>
          <h3 className="section-label mb-4">Loading</h3>
          <SpectrogramSkeleton className="h-56" />
          <Skeleton className="mt-5 h-5 w-48 max-w-full" />
          <Skeleton className="mt-2 h-4 w-32" />
        </Card>
        <div className="grid gap-4">
          <EmptyState
            title="No unknown calls yet"
            description="Calls that match no known species gather here. Analyze a recording to start."
            action={
              <Button>
                <Upload />
                Upload audio
              </Button>
            }
          />
          {failed ? (
            <ErrorState
              title="Observations did not load"
              description="The analysis server is not responding. Check that it is running, then try again."
              onRetry={() => {
                setFailed(false)
                setTimeout(() => setFailed(true), 1500)
              }}
            />
          ) : (
            <Skeleton className="h-60 rounded-card" />
          )}
        </div>
      </div>
    </Section>
  )
}

function ToastDemo() {
  const [confirmed, setConfirmed] = useState(false)
  return (
    <Section id="toast" intro="A toast confirms a change that already happened and offers to undo it.">
      <div className="flex flex-wrap items-center gap-4">
        <Button
          variant="secondary"
          disabled={confirmed}
          onClick={() => {
            setConfirmed(true)
            toastWithUndo("Label confirmed", () => setConfirmed(false), "Nilgiri Laughingthrush")
          }}
        >
          Confirm label
        </Button>
        <p aria-live="polite" className="text-sm text-ink-secondary">
          {confirmed ? "Confirmed. Choose Undo in the toast to reverse it." : "Not confirmed yet."}
        </p>
      </div>
    </Section>
  )
}

function Charts() {
  return (
    <Section
      id="charts"
      intro="Faint horizontal grid, no axis lines, mono ticks and glass tooltips. Series take their outcome colour. These figures are sample data."
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Dawn and dusk carry most calls</CardTitle>
            <CardDescription>Detections by hour of day</CardDescription>
          </CardHeader>
          <HourlyChart />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Outcomes by site</CardTitle>
            <CardDescription>Observations at each recorder</CardDescription>
          </CardHeader>
          <SiteChart />
        </Card>
      </div>
    </Section>
  )
}

const navLink =
  "focus-ring block rounded-control px-3 py-1.5 text-sm whitespace-nowrap text-ink-secondary transition-colors duration-150 ease-out hover:bg-raised hover:text-ink active:bg-overlay"

export function Styleguide() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-canvas">
        <div className="mx-auto flex h-14 max-w-360 items-center justify-between px-5 lg:px-8">
          <Logo className="-ml-2" />
          <ThemeToggle />
        </div>
      </header>
      <div className="mx-auto max-w-360 px-5 lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-12 lg:px-8">
        <nav aria-label="Styleguide sections" className="hidden lg:block">
          <ul className="sticky top-14 -ml-3 py-10">
            {SECTIONS.map(([id, title]) => (
              <li key={id}>
                <a href={`#${id}`} className={navLink}>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <motion.main variants={pageFade} initial="hidden" animate="visible" className="min-w-0">
          <div className="relative isolate py-10 lg:py-14">
            <div
              aria-hidden
              className="absolute inset-0 -z-10 bg-radial-[ellipse_at_50%_40%] from-overlay to-transparent to-70%"
            />
            <h1 className="text-3xl text-ink">Canopy at Night</h1>
            <p className="mt-3 mb-10 max-w-140 text-lg text-ink-secondary">
              The CanopyIQ design system. A forest research lab after dark, where the recording is the brightest thing on
              screen.
            </p>
            <SpectrogramPlate />
          </div>
          <Colour />
          <Type />
          <Shape />
          <Buttons />
          <Cards />
          <Labels />
          <TooltipAndTabs />
          <Drawer />
          <States />
          <ToastDemo />
          <Charts />
        </motion.main>
      </div>
    </>
  )
}
