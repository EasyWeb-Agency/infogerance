import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { anchor } from '@/lib/editorial'
import { YouTubeLite } from './YouTubeLite'

type HeadingNode = { tag: string; children: { text?: string }[] }

/** Titres H2 avec ancre (sommaire) ; H1 ramené à H2 : la page a déjà son H1. */
const makeConverters = (): JSXConvertersFunction => ({ defaultConverters }) => ({
  ...defaultConverters,
  // Images insérées dans le texte : légende et crédit.
  upload: ({ node }: { node: unknown }) => {
    const n = node as { value?: { url?: string; alt?: string; credit?: string; width?: number; height?: number; sizes?: { hero?: { url?: string } } } | number; fields?: { caption?: string } | null }
    if (!n.value || typeof n.value !== 'object') return null
    const v = n.value
    const caption = [n.fields?.caption, v.credit ? `Photo : ${v.credit}` : ''].filter(Boolean).join(' · ')
    return (
      <figure className="prose-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={v.sizes?.hero?.url || v.url} alt={v.alt ?? ''} width={v.width} height={v.height} loading="lazy" />
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    )
  },
  // Blocs insérés dans le texte : vidéo YouTube légère.
  blocks: {
    video: ({ node }: { node: unknown }) => {
      const f = (node as unknown as { fields: { youtubeId: string; title: string; channel: string } }).fields
      return (
        <div className="prose-video">
          <YouTubeLite id={f.youtubeId} title={f.title} channel={f.channel} />
        </div>
      )
    },
  },
  heading: ({ node, nodesToJSX }) => {
    const n = node as unknown as HeadingNode
    const children = nodesToJSX({ nodes: node.children })
    const text = n.children.map((c) => c.text ?? '').join('')
    if (n.tag === 'h1' || n.tag === 'h2') return <h2 id={anchor(text)}>{children}</h2>
    const Tag = (['h3', 'h4', 'h5', 'h6'].includes(n.tag) ? n.tag : 'h3') as 'h3'
    return <Tag>{children}</Tag>
  },
  // Tableaux : rendu sobre (styles du site), défilement horizontal sur téléphone.
  table: ({ node, nodesToJSX }) => (
    <div className="ptable">
      <table>
        <tbody>{nodesToJSX({ nodes: node.children })}</tbody>
      </table>
    </div>
  ),
  tablerow: ({ node, nodesToJSX }) => <tr>{nodesToJSX({ nodes: node.children })}</tr>,
  tablecell: ({ node, nodesToJSX }) => {
    const header = ((node as unknown as { headerState?: number }).headerState ?? 0) > 0
    const children = nodesToJSX({ nodes: node.children })
    return header ? <th scope="col">{children}</th> : <td>{children}</td>
  },
})

export function Prose({ content }: { content: unknown }) {
  if (!content) return null
  return <RichText className="prose" data={content as SerializedEditorState} converters={makeConverters()} />
}
