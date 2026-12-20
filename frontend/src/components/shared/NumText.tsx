/** Plain text with every number set in mono, for labels that mix words and digits. */
export function NumText({ children }: { children: string }) {
  return children.split(/((?:\w+-)?\w*\d[\w.,:]*)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="num">
        {part}
      </span>
    ) : (
      part
    )
  )
}
