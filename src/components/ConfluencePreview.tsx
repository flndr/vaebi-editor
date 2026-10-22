import { InfoIcon } from 'lucide-react'
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import type { DocBlock, DocInline, DocPage } from '@/features/raci/raci.docs'
import type { ResponsibilityLetter } from '@/features/raci/raci.roles'
import { cn } from '@/lib/utils'

// Preview of the exported page in the look of Confluence. The sheet stays light in dark mode on
// purpose: it shows how the page will look in Confluence.

/** Confluence status lozenges (light background, coloured uppercase text). */
const LOZENGE: Record<ResponsibilityLetter, string> = {
  V: 'bg-[#FFEBE6] text-[#BF2600]',
  A: 'bg-[#DEEBFF] text-[#0747A6]',
  E: 'bg-[#E3FCEF] text-[#006644]',
  B: 'bg-[#DFE1E6] text-[#42526E]',
  I: 'bg-[#DFE1E6] text-[#42526E]',
}

/**
 * Confluence uses a sans-serif UI font; the bundled Inter comes first, because on Linux fontconfig
 * may map system font names (even "-apple-system") to any font, including a monospace one.
 */
const CONFLUENCE_FONT = "'Inter Variable', 'Segoe UI', sans-serif"

const CELL = 'border border-[#C1C7D0] px-2.5 py-1.5 text-left align-top'
const HEADER_CELL = `${CELL} bg-[#F4F5F7] font-semibold`

const headingId = (index: number) => `cfl-heading-${index}`

function renderInline(parts: readonly DocInline[]): ReactNode {
  return parts.map((part, index) => {
    switch (part.kind) {
      case 'text':
        return (
          <Fragment key={index}>
            {part.text.split('\n').map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </Fragment>
        )
      case 'strong':
        return <strong key={index}>{part.text}</strong>
      case 'badge':
        return (
          <span
            key={index}
            className={cn('mx-px inline-block rounded-[3px] px-1 align-[1px] text-[11px] leading-4 font-bold uppercase', LOZENGE[part.letter])}
          >
            {part.letter}
          </span>
        )
    }
  })
}

/**
 * The page as Confluence shows it. `bare` drops the sheet frame (for printing); headings then stay
 * with the table below them and tables are not split across pages.
 */
export function ConfluencePreview({ page, bare = false }: { page: DocPage; bare?: boolean }) {
  // Headings get ids in document order, so the table of contents (level 2 only) can link to them.
  const headings: { level: 2 | 3; text: string; id: string }[] = []
  const collect = (blocks: readonly DocBlock[]) => {
    for (const block of blocks) {
      if (block.kind === 'heading') headings.push({ level: block.level, text: block.text, id: headingId(headings.length) })
      else if (block.kind === 'info') collect(block.blocks)
    }
  }
  collect(page.blocks)
  let headingIndex = 0

  const renderBlocks = (blocks: readonly DocBlock[]): ReactNode =>
    blocks.map((block, index) => {
      switch (block.kind) {
        case 'heading': {
          const id = headingId(headingIndex++)
          return block.level === 2 ? (
            <h2 key={index} id={id} className="mt-9 mb-2 text-[20px] leading-7 font-medium tracking-[-0.008em] break-after-avoid first:mt-0">
              {block.text}
            </h2>
          ) : (
            <h3 key={index} id={id} className="mt-6 mb-1.5 text-[16px] leading-6 font-semibold break-after-avoid">
              {block.text}
            </h3>
          )
        }
        case 'paragraph':
          return (
            <p key={index} className="my-2">
              {renderInline(block.content)}
            </p>
          )
        case 'table':
          return (
            <div key={index} className="my-3 overflow-x-auto break-inside-avoid print:overflow-visible">
              <table className="w-full border-collapse text-[14px] leading-6">
                {block.header && (
                  <thead>
                    <tr>
                      {block.header.map((cell, cellIndex) => (
                        <th key={cellIndex} className={HEADER_CELL}>
                          {cell}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, cellIndex) =>
                        block.rowHeaders && cellIndex === 0 ? (
                          <th key={cellIndex} scope="row" className={cn(HEADER_CELL, 'whitespace-nowrap')}>
                            {renderInline(cell)}
                          </th>
                        ) : (
                          <td key={cellIndex} className={CELL}>
                            {renderInline(cell)}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        case 'info':
          return (
            <div key={index} className="my-3 flex gap-3 rounded-[3px] bg-[#DEEBFF] px-4 py-3">
              <InfoIcon className="mt-0.5 size-5 shrink-0 fill-[#0052CC] text-[#DEEBFF]" aria-hidden />
              <div className="min-w-0 [&>p:first-of-type]:mt-0 [&>p:last-child]:mb-0">
                {block.title && <p className="mb-1 font-semibold">{block.title}</p>}
                {renderBlocks(block.blocks)}
              </div>
            </div>
          )
        case 'toc':
          return (
            <nav key={index} aria-label="Inhalt der Seite" className="my-3 text-[14px]">
              <ul className="space-y-0.5">
                {headings
                  .filter((heading) => heading.level === 2)
                  .map((heading) => (
                    <li key={heading.id}>
                      <a href={`#${heading.id}`} className="text-[#0052CC] hover:underline">
                        {heading.text}
                      </a>
                    </li>
                  ))}
              </ul>
            </nav>
          )
      }
    })

  return (
    <article
      aria-label={`Vorschau: ${page.title}`}
      className={cn(
        'bg-white text-[15px] leading-6 text-[#172B4D]',
        // Bare: one pixel of room, so the outer table borders (half outside the table) are not cut off.
        bare ? 'px-px' : 'mx-auto max-w-[1100px] rounded-md px-10 py-8 shadow-sm ring-1 ring-black/5',
      )}
      style={{ fontFamily: CONFLUENCE_FONT }}
    >
      <h1 className="mb-6 text-[28px] leading-8 font-medium tracking-[-0.01em]">{page.title}</h1>
      {renderBlocks(page.blocks)}
    </article>
  )
}
