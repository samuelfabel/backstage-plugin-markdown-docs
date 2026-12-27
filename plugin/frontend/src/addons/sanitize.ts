import { isSafeImageUrl, isSafeMediaUrl } from '../components/markdownExtensions';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ALLOWED_TAGS = new Set([
  // HTML elements that addon renderers can produce.
  'a',
  'abbr',
  'article',
  'aside',
  'b',
  'blockquote',
  'br',
  'caption',
  'cite',
  'code',
  'col',
  'colgroup',
  'dd',
  'del',
  'details',
  'dfn',
  'div',
  'dl',
  'dt',
  'em',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'i',
  'img',
  'ins',
  'kbd',
  'li',
  'main',
  'mark',
  'nav',
  'ol',
  'p',
  'pre',
  'q',
  'rp',
  'rt',
  'ruby',
  's',
  'samp',
  'section',
  'small',
  'span',
  'strong',
  'sub',
  'summary',
  'sup',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'time',
  'tr',
  'u',
  'ul',
  'var',
  'wbr',
  // SVG elements.
  'svg',
  'g',
  'defs',
  'desc',
  'title',
  'symbol',
  'use',
  'path',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'text',
  'tspan',
  'textpath',
  'marker',
  'lineargradient',
  'radialgradient',
  'stop',
  'clippath',
  'mask',
  'pattern',
  'filter',
  'feblend',
  'fecolormatrix',
  'fecomponenttransfer',
  'fecomposite',
  'feconvolvematrix',
  'fediffuselighting',
  'fedisplacementmap',
  'fedistantlight',
  'fedropshadow',
  'feflood',
  'fefunca',
  'fefuncb',
  'fefuncg',
  'fefuncr',
  'fegaussianblur',
  'feimage',
  'femerge',
  'femergenode',
  'femorphology',
  'feoffset',
  'fepointlight',
  'fespecularlighting',
  'fespotlight',
  'fetile',
  'feturbulence',
  'foreignobject',
  'image',
  'switch',
  // MathML elements used by KaTeX and MathJax.
  'math',
  'mrow',
  'mi',
  'mn',
  'mo',
  'ms',
  'mtext',
  'mspace',
  'msup',
  'msub',
  'msubsup',
  'mfrac',
  'msqrt',
  'mroot',
  'mover',
  'munder',
  'munderover',
  'mtable',
  'mtr',
  'mtd',
  'mstyle',
  'mpadded',
  'mphantom',
  'menclose',
  'mmultiscripts',
  'mprescripts',
  'semantics',
  'annotation',
  'annotation-xml',
  'none',
  // MathJax output wrapper.
  'mjx-container',
]);

const REMOVED_ATTRIBUTES = new Set([
  'srcdoc',
  'formaction',
  'action',
  'background',
  'cite',
  'longdesc',
  'ping',
  'poster',
  'data',
  'is',
]);

const PAINT_ATTRIBUTES = new Set([
  'fill',
  'stroke',
  'filter',
  'clip-path',
  'mask',
  'marker-start',
  'marker-mid',
  'marker-end',
  'cursor',
]);

function sanitizeCssUrl(match: string, raw: string): string {
  const value = raw.trim().replace(/^['"]|['"]$/g, '');
  if (/^#[A-Za-z0-9_.:-]+$/.test(value)) return match;
  if (/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(value)) {
    return match;
  }
  return 'none';
}

function sanitizeCss(css: string): string {
  return css
    .replace(/@import[^;]*(?:;|$)/gi, '')
    .replace(/@namespace[^;]*(?:;|$)/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/(?:java|vb)script\s*:/gi, '')
    .replace(/-moz-binding\s*:/gi, '')
    .replace(/behavior\s*:/gi, '')
    .replace(/url\s*\(([^)]*)\)/gi, sanitizeCssUrl);
}

function isSafeLinkUrl(value: string): boolean {
  const url = value.trim();
  if (!url) return false;
  if (/^(?:mailto|xmpp|irc|ircs|tel):/i.test(url)) return true;
  return isSafeMediaUrl(url);
}

export function isAllowedAddonTag(tag: string): boolean {
  return ALLOWED_TAGS.has(tag.toLowerCase());
}

export function isSafeAddonLinkUrl(value: unknown): value is string {
  return typeof value === 'string' && isSafeLinkUrl(value);
}

export function isSafeAddonImageUrl(value: unknown): value is string {
  return typeof value === 'string' && isSafeImageUrl(value);
}

export function sanitizeAddonCss(value: string): string {
  return sanitizeCss(value);
}

function sanitizedHref(tag: string, value: string): string | null {
  const url = value.trim();
  if (!url) return null;
  if (tag === 'a') return isSafeLinkUrl(url) ? url : null;
  if (tag === 'image' || tag === 'feimage') {
    return isSafeImageUrl(url) ? url : null;
  }
  return /^#[A-Za-z0-9_.:-]+$/.test(url) ? url : null;
}

function sanitizeAttributes(element: Element, tag: string): boolean {
  for (const attr of Array.from(element.attributes)) {
    const name = attr.name.toLowerCase();
    const value = attr.value;

    if (
      name.startsWith('on') ||
      REMOVED_ATTRIBUTES.has(name) ||
      name === 'srcset'
    ) {
      element.removeAttributeNode(attr);
      continue;
    }

    if (name === 'style') {
      const cleaned = sanitizeCss(value);
      if (cleaned.trim()) attr.value = cleaned;
      else element.removeAttributeNode(attr);
      continue;
    }

    if (name === 'href' || name === 'xlink:href') {
      const safe = sanitizedHref(tag, value);
      if (safe === null) element.removeAttributeNode(attr);
      else attr.value = safe;
      continue;
    }

    if (name === 'src') {
      if (tag !== 'img' || !isSafeImageUrl(value)) {
        if (tag === 'img') return false;
        element.removeAttributeNode(attr);
      }
      continue;
    }

    if (PAINT_ATTRIBUTES.has(name)) {
      const cleaned = sanitizeCss(value);
      if (cleaned.trim()) attr.value = cleaned;
      else element.removeAttributeNode(attr);
      continue;
    }

    if (
      name === 'xmlns' ||
      name === 'xmlns:xlink' ||
      name === 'xml:space' ||
      name === 'xml:lang'
    ) {
      continue;
    }

    if (name.includes(':')) {
      element.removeAttributeNode(attr);
      continue;
    }

    if (!/^[a-z][a-z0-9-]*$/i.test(name)) {
      element.removeAttributeNode(attr);
    }
  }

  if (tag === 'img' && !element.getAttribute('src')) return false;

  if (tag === 'a' && element.getAttribute('target') === '_blank') {
    element.setAttribute('rel', 'noopener noreferrer');
  }
  return true;
}

type SanitizeContext = {
  inSvg: boolean;
  inForeignObject: boolean;
};

function sanitizeElement(element: Element, context: SanitizeContext): void {
  const tag = element.localName.toLowerCase();
  const insideSvg = context.inSvg || tag === 'svg';
  const insideForeignObject = context.inForeignObject || tag === 'foreignobject';

  if (tag === 'style') {
    if (!insideSvg || insideForeignObject) {
      element.remove();
      return;
    }
    const cleaned = sanitizeCss(element.textContent ?? '');
    if (cleaned.trim()) element.textContent = cleaned;
    else element.remove();
    return;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    element.remove();
    return;
  }

  if (!sanitizeAttributes(element, tag)) {
    element.remove();
    return;
  }

  const childContext: SanitizeContext = {
    inSvg: insideSvg,
    inForeignObject: insideForeignObject,
  };
  for (const child of Array.from(element.children)) {
    sanitizeElement(child, childContext);
  }
}

function sanitizeChildren(parent: Node, context: SanitizeContext): void {
  for (const child of Array.from(parent.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      parent.removeChild(child);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      sanitizeElement(child as Element, context);
    }
  }
}

/** Parses HTML and returns only safe nodes in a fragment. */
function sanitizeHtml(html: string, doc: Document): DocumentFragment {
  const template = doc.createElement('template');
  template.innerHTML = html;
  sanitizeChildren(template.content, { inSvg: false, inForeignObject: false });
  return template.content;
}

/** Replaces an element's content with sanitized addon output. */
export function setSanitizedHtml(element: Element, html: string): void {
  const doc = element.ownerDocument ?? document;
  element.replaceChildren(sanitizeHtml(html, doc));
}

/** Removes dangerous nodes and attributes from a live addon DOM subtree. */
export function sanitizeAddonElement(root: Element): void {
  if (root.namespaceURI === SVG_NS || root.localName.toLowerCase() === 'svg') {
    sanitizeElement(root, { inSvg: false, inForeignObject: false });
    return;
  }
  if (!ALLOWED_TAGS.has(root.localName.toLowerCase())) {
    root.replaceChildren();
    return;
  }
  sanitizeAttributes(root, root.localName.toLowerCase());
  const context: SanitizeContext = {
    inSvg: root.localName.toLowerCase() === 'svg',
    inForeignObject: root.localName.toLowerCase() === 'foreignobject',
  };
  sanitizeChildren(root, context);
}
