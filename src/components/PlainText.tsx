/**
 * Texte saisi par une entreprise, affiché sans HTML : une ligne vide sépare les paragraphes,
 * les lignes qui commencent par « - » ou « • » forment une liste.
 */
export function PlainText({ text, className }: { text: string; className?: string }) {
  const blocks: ({ kind: 'p'; lines: string[] } | { kind: 'ul'; items: string[] })[] = []
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim()
    const last = blocks[blocks.length - 1]
    if (!line) {
      blocks.push({ kind: 'p', lines: [] })
      continue
    }
    const item = line.match(/^[-•*]\s+(.*)$/)
    if (item) {
      if (last?.kind === 'ul') last.items.push(item[1])
      else blocks.push({ kind: 'ul', items: [item[1]] })
    } else if (last?.kind === 'p') last.lines.push(line)
    else blocks.push({ kind: 'p', lines: [line] })
  }
  return (
    <div className={className}>
      {blocks.map((b, i) =>
        b.kind === 'ul' ? (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{it}</li>
            ))}
          </ul>
        ) : b.lines.length ? (
          <p key={i}>{b.lines.join(' ')}</p>
        ) : null,
      )}
    </div>
  )
}
