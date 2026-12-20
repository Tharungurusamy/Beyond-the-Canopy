import type { Variants } from "framer-motion"

const ease = [0.16, 1, 0.3, 1] as const

export const pageFade: Variants = {
  hidden: { opacity: 0, y: 4 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease } },
}
