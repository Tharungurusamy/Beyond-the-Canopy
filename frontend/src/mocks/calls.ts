import type { AudioEvidence } from "@/api/types"

/** How scripts/make-audio.mjs draws each call. */
export type CallStyle = "fall" | "rise" | "wander" | "hoot" | "buzz" | "tick" | "growl" | "rain" | "wind" | "engine"
type Highlight = AudioEvidence["highlight"]
export type Call = { style: CallStyle; notes: number; highlight: Highlight }

const call = (style: CallStyle, notes: number, start_s: number, end_s: number, low_hz: number, high_hz: number): Call => ({
  style,
  notes,
  highlight: { start_s, end_s, low_hz, high_hz },
})

/** One sample recording per sound, public/media/<key>.wav. The mocks and the audio script both read
    this table, so the box always sits on the call you can hear. */
export const CALLS = {
  "nilgiri-laughingthrush": call("fall", 7, 1.2, 2.4, 2000, 6000),
  "malabar-whistling-thrush": call("wander", 6, 0.9, 3.1, 1500, 4500),
  "nilgiri-flycatcher": call("wander", 9, 1.4, 2.9, 3000, 7500),
  "white-bellied-shortwing": call("wander", 5, 1.6, 3.4, 2500, 6500),
  "black-and-orange-flycatcher": call("buzz", 5, 1.1, 2.3, 4000, 8500),
  "nilgiri-wood-pigeon": call("hoot", 4, 0.8, 3.6, 250, 900),
  "malabar-grey-hornbill": call("buzz", 9, 1, 3.2, 800, 3500),
  "indian-scimitar-babbler": call("hoot", 8, 1.2, 2.8, 700, 2600),
  "nilgiri-tahr": call("fall", 1, 2, 2.6, 1500, 4000),
  "indian-gaur": call("growl", 1, 1, 3, 80, 600),
  "malabar-giant-squirrel": call("buzz", 10, 1.3, 3.3, 2000, 6500),
  sambar: call("growl", 2, 1.8, 2.8, 500, 2000),
  "nilgiri-langur": call("hoot", 6, 0.9, 3.4, 300, 1400),
  "himalayan-monal": call("rise", 4, 1, 3, 1200, 4200),
  "u-01": call("fall", 2, 1.4, 2.6, 2800, 5200),
  "u-02": call("hoot", 9, 0.8, 3.8, 350, 900),
  "u-03": call("tick", 18, 1.2, 2.9, 4500, 9000),
  "u-04": call("rise", 2, 0.9, 3.2, 1800, 3600),
  "u-05": call("tick", 14, 0.7, 4.3, 6000, 11000),
  rain: call("rain", 0, 0.5, 4.5, 100, 9000),
  wind: call("wind", 0, 0.6, 4.1, 50, 800),
  engine: call("engine", 0, 0.4, 4.6, 60, 1200),
} as const satisfies Record<string, Call>

export type CallKey = keyof typeof CALLS

/** "Black-and-orange Flycatcher" to "black-and-orange-flycatcher", the name of its sample files. */
export const slug = (species: string) => species.toLowerCase().replace(/\W+/g, "-")
