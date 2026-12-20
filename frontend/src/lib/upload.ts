export type EvidenceKind = "audio" | "image"
type FileFacts = Pick<File, "name" | "size" | "type">

const MB = 1024 * 1024

// ponytail: the API does not state its limits, so these are ours. Match them to the server's once it has some.
export const UPLOADS: Record<EvidenceKind, { extensions: string[]; maxBytes: number; formats: string }> = {
  audio: { extensions: ["wav", "mp3", "flac", "ogg", "m4a"], maxBytes: 50 * MB, formats: "WAV, MP3, FLAC, OGG or M4A, up to 50 MB" },
  image: { extensions: ["jpg", "jpeg", "png", "webp"], maxBytes: 20 * MB, formats: "JPG, PNG or WebP, up to 20 MB" },
}

/** For the file picker. */
export const accept = (kind: EvidenceKind) => UPLOADS[kind].extensions.map((extension) => `.${extension}`).join(",")

/** By extension, because Windows often leaves the type of a field recording empty. */
export function kindOf({ name }: Pick<File, "name">): EvidenceKind | null {
  const extension = name.split(".").at(-1)!.toLowerCase()
  if (UPLOADS.audio.extensions.includes(extension)) return "audio"
  return UPLOADS.image.extensions.includes(extension) ? "image" : null
}

/** What is wrong with a file, or null when it can be sent. */
export function problemWith(kind: EvidenceKind, file: FileFacts): string | null {
  const { formats, maxBytes } = UPLOADS[kind]
  if (kindOf(file) !== kind) return `${file.name} is not a supported ${kind === "audio" ? "recording" : "photo"}. Use ${formats}.`
  if (file.size === 0) return `${file.name} is empty. Choose another file.`
  if (file.size > maxBytes) return `${file.name} is ${formatBytes(file.size)}. The limit is ${formatBytes(maxBytes)}.`
  return null
}

/** Sorts dropped files into their slots. The first of each kind wins, and anything unsupported is named. */
export function sortFiles<T extends Pick<File, "name">>(files: T[]) {
  return {
    audio: files.find((file) => kindOf(file) === "audio"),
    image: files.find((file) => kindOf(file) === "image"),
    unsupported: files.filter((file) => kindOf(file) === null).map(({ name }) => name),
  }
}

export const formatBytes = (bytes: number) =>
  bytes < MB ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / MB).toFixed(1).replace(".0", "")} MB`

/** Says what to do next, from the HTTP status. No status means the server never answered. */
export function analysisFailure(status?: number) {
  if (status === 413) return { title: "The files are too large", description: "The analysis server refused them. Trim the recording or resize the photo, then try again." }
  if (status !== undefined && status >= 400 && status < 500) {
    return { title: "The files could not be read", description: "The analysis server did not accept them. Check that they open on your computer, or choose others." }
  }
  if (status !== undefined) return { title: "The analysis failed", description: "Something went wrong on the analysis server. Your files are still here, so you can try again." }
  return { title: "The analysis server is not responding", description: "Check that it is running, then try again. Your files are still here." }
}
