import sanitize from 'sanitize-html';
import { safeHttps } from './presentation';

export function cleanInline(html: string) {
  return sanitize(html, {
    allowedTags: ['strong', 'em', 'a', 'br', 's', 'del', 'sub', 'sup', 'code'],
    allowedAttributes: { a: ['href', 'title'] },
    allowedSchemes: ['https'],
    allowProtocolRelative: false,
    transformTags: {
      a: (tagName, { href, title }) => {
        const url = safeHttps(href);
        return { tagName: url ? tagName : 'span', attribs: url ? { href: url, ...(title ? { title } : {}) } : {} };
      },
    },
  });
}
