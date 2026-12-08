import type { ReactNode } from 'react';
import { cleanInline } from '@/lib/inline';
import { safeHttps, type Entities } from '@/lib/presentation';

export function Picture({ image, priority = false }: { image: Pick<Entities['MediaReference'], 'url' | 'alt' | 'width' | 'height'>; priority?: boolean }) {
  const src = safeHttps(image.url);
  if (!src) return null;
  // The browser requests approved editorial URLs directly, without an image proxy.
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img src={src} alt={image.alt} width={image.width || undefined} height={image.height || undefined}
    loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" />;
}

function Inline({ html }: { html: string }) {
  return <span dangerouslySetInnerHTML={{ __html: cleanInline(html) }} />;
}

function List({ block, depth = 0 }: { block: Entities['ListBlock']; depth?: number }) {
  if (depth >= 8) return null;
  const Tag = block.ordered ? 'ol' : 'ul';
  return <Tag start={block.ordered ? block.start ?? undefined : undefined} reversed={block.ordered && block.reversed}>
    {block.items.slice(0, 500).map((item, i) => <li key={i}><Inline html={item.html} />
      {item.children.map((child, j) => <List key={j} block={child} depth={depth + 1} />)}</li>)}
  </Tag>;
}

function rows(data: Entities['TableCell'][][], header = false) {
  return data.map((row, i) => <tr key={i}>{row.map((cell, j) => cell.kind === 'header'
    ? <th key={j} scope={header ? 'col' : j === 0 ? 'row' : undefined}><Inline html={cell.html} /></th>
    : <td key={j}><Inline html={cell.html} /></td>)}</tr>);
}

export function Editorial({ content }: { content: Entities['ContentBlock'][] }) {
  return <div className="editorial">{content.slice(0, 500).map((block, index) => {
    let node: ReactNode;
    switch (block.type) {
      case 'paragraph': node = <p><Inline html={block.html} /></p>; break;
      case 'heading': {
        const Heading = ({2:'h2', 3:'h3', 4:'h4', 5:'h5', 6:'h6'} as const)[block.level] ?? 'h2';
        node = <Heading><Inline html={block.html} /></Heading>;
        break;
      }
      case 'list': node = <List block={block} />; break;
      case 'quote': node = <blockquote>
        {block.content.map((part, i) => <p key={i}><Inline html={part.html} /></p>)}
        {block.citation && <cite><Inline html={block.citation} /></cite>}
      </blockquote>; break;
      case 'image': {
        if (!safeHttps(block.url)) return null;
        const link = safeHttps(block.link);
        node = <figure>{link ? <a href={link}><Picture image={block} /></a> : <Picture image={block} />}
          {block.caption && <figcaption><Inline html={block.caption} /></figcaption>}
        </figure>;
        break;
      }
      case 'separator': node = <hr />; break;
      case 'table': node = <div className="editorial-scroll" role="region" aria-label="Tabela editorial" tabIndex={0}>
        <table>
          {block.caption && <caption><Inline html={block.caption} /></caption>}
          {!!block.head.length && <thead>{rows(block.head, true)}</thead>}
          <tbody>{rows(block.body)}</tbody>
          {!!block.foot.length && <tfoot>{rows(block.foot)}</tfoot>}
        </table>
      </div>; break;
      default: return null;
    }
    return <div key={index} className="editorial-block">{node}</div>;
  })}</div>;
}
