import { useMemo } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import {
  isAbsoluteHttpUrl,
  isSafeImageUrl,
  isSafeMediaUrl,
  prepareMarkdown,
  rehypeMarkdownExtensions,
} from './markdownExtensions';

/**
 * Renders Markdown to sanitized HTML.
 *
 * The HTML goes into React with `dangerouslySetInnerHTML`, so React never
 * reconciles the nodes inside. Addons can add and remove elements there
 * without breaking the page. The `language-*` class on fenced code blocks is
 * kept, because the addons use it to find their blocks.
 */
const useStyles = makeStyles(
  theme => ({
    root: {
      '& table': {
        borderCollapse: 'collapse',
        border: `1px solid ${theme.palette.border}`,
      },
      '& th, & td': {
        border: `1px solid ${theme.palette.border}`,
        padding: theme.spacing(1),
      },
      '& th': {
        backgroundColor: theme.palette.background.paper,
      },
      '& a': {
        color: theme.palette.link,
      },
      '& img': {
        maxWidth: '100%',
        height: 'auto',
      },
      '& .markdown-docs-gallery': {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: theme.spacing(1.5),
        margin: theme.spacing(1.5, 0),
      },
      '& .markdown-docs-gallery-title': {
        gridColumn: '1 / -1',
        fontWeight: 600,
        marginBottom: theme.spacing(0.75),
      },
      '& .markdown-docs-gallery-item': {
        margin: 0,
      },
      '& .markdown-docs-gallery-item img': {
        width: '100%',
        height: 'auto',
        display: 'block',
        borderRadius: 4,
      },
      '& .markdown-docs-gallery-item figcaption': {
        marginTop: theme.spacing(0.5),
        fontSize: '0.85em',
        color: theme.palette.textSubtle,
      },
      '& .markdown-docs-embed': {
        margin: theme.spacing(1, 0),
      },
      '& .markdown-docs-embed iframe': {
        width: '100%',
        aspectRatio: '16 / 9',
        border: 0,
        display: 'block',
      },
      '& .markdown-docs-embed video': {
        width: '100%',
        height: 'auto',
      },
      '& .markdown-docs-embed audio': {
        width: '100%',
      },
      '& .markdown-docs-embed video, & .markdown-docs-embed audio': {
        maxWidth: '100%',
      },
      '& .markdown-docs-svg svg': {
        maxWidth: '100%',
        height: 'auto',
      },
      '& pre': {
        backgroundColor: theme.palette.type === 'dark' ? '#1b1d22' : '#f6f8fa',
        borderRadius: 4,
        padding: theme.spacing(1.5),
        overflowX: 'auto',
      },
      '& code': {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '0.875em',
      },
      '& blockquote': {
        margin: theme.spacing(1, 0),
        paddingLeft: theme.spacing(2),
        borderLeft: `4px solid ${theme.palette.border}`,
        color: theme.palette.textSubtle,
      },
      '& mark': {
        backgroundColor: theme.palette.type === 'dark' ? '#5c4b00' : '#fff8c5',
        color: 'inherit',
        padding: '0 2px',
      },
      '& ins, & .underline': {
        textDecoration: 'underline',
      },
      '& abbr[title]': {
        textDecoration: 'underline dotted',
        cursor: 'help',
      },
      '& kbd': {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '0.85em',
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 3,
        padding: '1px 4px',
        backgroundColor: theme.palette.background.paper,
      },
      '& dl.markdown-docs-def dt': {
        fontWeight: 600,
      },
      '& dl.markdown-docs-def dd': {
        marginLeft: theme.spacing(2),
      },
      '& .markdown-docs-spoiler': {
        backgroundColor: theme.palette.type === 'dark' ? '#444' : '#222',
        color: 'transparent',
        borderRadius: 2,
        padding: '0 2px',
        cursor: 'pointer',
        '&:hover': {
          color: theme.palette.text.primary,
          backgroundColor: theme.palette.type === 'dark' ? '#555' : '#ddd',
        },
      },
      '& .markdown-docs-toc': {
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 4,
        padding: theme.spacing(1),
        margin: theme.spacing(1, 0),
        '& ul': {
          margin: 0,
          paddingLeft: theme.spacing(2),
          listStyle: 'none',
        },
      },
      '& .markdown-docs-progress': {
        display: 'flex',
        alignItems: 'center',
        gap: theme.spacing(1),
        margin: theme.spacing(0.5, 0),
      },
      '& .markdown-docs-progress progress': {
        width: '100%',
      },
      '& .markdown-docs-critic-comment': {
        color: theme.palette.textSubtle,
        fontStyle: 'italic',
      },
      '& .markdown-docs-code-block': {
        margin: theme.spacing(1, 0),
      },
      '& .markdown-docs-cards': {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: theme.spacing(1.5),
        margin: theme.spacing(1.5, 0),
      },
      '& .markdown-docs-card': {
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 6,
        padding: theme.spacing(1.5),
        backgroundColor: theme.palette.background.paper,
        '& > :last-child': {
          marginBottom: 0,
        },
      },
      '& .markdown-docs-card-title': {
        fontWeight: 600,
        marginBottom: theme.spacing(0.75),
      },
      '& .markdown-docs-badge': {
        display: 'inline-block',
        padding: '0.1em 0.55em',
        borderRadius: 999,
        border: `1px solid ${theme.palette.border}`,
        backgroundColor:
          theme.palette.type === 'dark' ? '#2d333b' : '#eaeef2',
        color: theme.palette.text.primary,
        fontSize: '0.78em',
        fontWeight: 600,
        lineHeight: 1.5,
        verticalAlign: 'middle',
      },
      '& .markdown-docs-badge.success': {
        borderColor: theme.palette.type === 'dark' ? '#2ea043' : '#82d39b',
        backgroundColor: theme.palette.type === 'dark' ? '#12361d' : '#dafbe1',
        color: theme.palette.type === 'dark' ? '#aff5b4' : '#116329',
      },
      '& .markdown-docs-badge.warning': {
        borderColor: theme.palette.type === 'dark' ? '#bb8009' : '#e3b341',
        backgroundColor: theme.palette.type === 'dark' ? '#3b2e00' : '#fff8c5',
        color: theme.palette.type === 'dark' ? '#f2cc60' : '#7d4e00',
      },
      '& .markdown-docs-badge.danger': {
        borderColor: theme.palette.type === 'dark' ? '#f85149' : '#ff8182',
        backgroundColor: theme.palette.type === 'dark' ? '#4b1113' : '#ffebe9',
        color: theme.palette.type === 'dark' ? '#ffdcd7' : '#a40e26',
      },
      '& .markdown-docs-badge.info': {
        borderColor: theme.palette.type === 'dark' ? '#58a6ff' : '#80ccff',
        backgroundColor: theme.palette.type === 'dark' ? '#0c2d6b' : '#ddf4ff',
        color: theme.palette.type === 'dark' ? '#b6e3ff' : '#0550ae',
      },
      '& a.md-button, & .md-button': {
        display: 'inline-block',
        padding: theme.spacing(0.75, 1.5),
        border: `1px solid ${theme.palette.link}`,
        borderRadius: 4,
        color: theme.palette.link,
        fontWeight: 600,
        lineHeight: 1.2,
        textDecoration: 'none',
        '&:hover': {
          backgroundColor: theme.palette.type === 'dark' ? '#1b2330' : '#f0f6ff',
        },
        '&:focus-visible': {
          outline: `2px solid ${theme.palette.link}`,
          outlineOffset: 2,
        },
      },
      '& a.md-button--primary, & .md-button--primary': {
        backgroundColor: theme.palette.link,
        borderColor: theme.palette.link,
        color: theme.palette.type === 'dark' ? '#0d1117' : '#ffffff',
        '&:hover': {
          backgroundColor: theme.palette.link,
          opacity: 0.9,
        },
      },
      '& .markdown-docs-task-list': {
        paddingLeft: theme.spacing(2.5),
      },
      '& .markdown-docs-task-item': {
        listStyle: 'none',
        margin: theme.spacing(0.25, 0),
      },
      '& .markdown-docs-task-checkbox': {
        marginRight: theme.spacing(0.75),
        verticalAlign: 'middle',
        cursor: 'pointer',
      },
      '& .markdown-docs-citation': {
        fontSize: '0.8em',
      },
      '& .markdown-docs-citation-link': {
        textDecoration: 'none',
      },
      '& .markdown-docs-xref': {
        textDecoration: 'underline',
      },
      '& .markdown-docs-bibliography': {
        margin: theme.spacing(1.5, 0),
        padding: theme.spacing(1, 1.5),
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 4,
        backgroundColor: theme.palette.background.paper,
      },
      '& .markdown-docs-bibliography-title': {
        fontWeight: 600,
        marginBottom: theme.spacing(0.75),
      },
      '& .markdown-docs-bibliography-entry': {
        margin: theme.spacing(0.5, 0),
      },
      '& .markdown-docs-bibliography-entry:target': {
        backgroundColor:
          theme.palette.type === 'dark' ? '#1b2330' : '#f0f6ff',
      },
      '& .markdown-docs-bibliography-number': {
        marginRight: theme.spacing(0.5),
        fontWeight: 600,
      },
      '& .markdown-docs-endnotes': {
        margin: theme.spacing(1.5, 0),
      },
      '& .markdown-docs-endnotes-title': {
        fontWeight: 600,
        fontSize: '1.05em',
        marginBottom: theme.spacing(0.5),
      },
      '& ruby rt': {
        fontSize: '0.6em',
      },
      '& .markdown-docs-figure': {
        margin: theme.spacing(1, 0),
      },
      '& .markdown-docs-figure figcaption': {
        marginTop: theme.spacing(0.5),
        color: theme.palette.textSubtle,
        fontSize: '0.9em',
      },
      '& .markdown-docs-figure figcaption p': {
        margin: 0,
      },
      '& .markdown-docs-fold-input': {
        position: 'absolute',
        width: 0,
        height: 0,
        opacity: 0,
        margin: 0,
        pointerEvents: 'none',
      },
      '& .markdown-docs-fold-label': {
        display: 'inline-block',
        marginTop: theme.spacing(0.5),
        fontSize: '0.8em',
        color: theme.palette.link,
        cursor: 'pointer',
        userSelect: 'none',
      },
      '& .markdown-docs-fold-less': {
        display: 'none',
      },
      '& .markdown-docs-foldable .markdown-docs-fold-hidden': {
        display: 'none',
      },
      '& .markdown-docs-fold-input:checked ~ pre .markdown-docs-fold-hidden': {
        display: 'block',
      },
      '& .markdown-docs-fold-input:checked ~ .markdown-docs-fold-label .markdown-docs-fold-more':
        {
          display: 'none',
        },
      '& .markdown-docs-fold-input:checked ~ .markdown-docs-fold-label .markdown-docs-fold-less':
        {
          display: 'inline',
        },
      '& .markdown-docs-fold-input:focus-visible ~ .markdown-docs-fold-label': {
        outline: `2px solid ${theme.palette.link}`,
        outlineOffset: 2,
      },
      '& .markdown-docs-tabs': {
        display: 'flex',
        flexWrap: 'wrap',
        margin: theme.spacing(1, 0),
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 4,
        overflow: 'hidden',
      },
      '& .markdown-docs-tab-input': {
        position: 'absolute',
        width: 0,
        height: 0,
        opacity: 0,
        margin: 0,
        pointerEvents: 'none',
      },
      '& .markdown-docs-tab-label': {
        padding: theme.spacing(0.75, 1.5),
        cursor: 'pointer',
        fontSize: '0.85em',
        fontWeight: 500,
        color: theme.palette.textSubtle,
        borderBottom: `1px solid ${theme.palette.border}`,
        backgroundColor: theme.palette.background.paper,
        userSelect: 'none',
      },
      '& .markdown-docs-tab-input:checked + .markdown-docs-tab-label': {
        color: 'inherit',
        borderBottom: `2px solid ${theme.palette.link}`,
        backgroundColor:
          theme.palette.type === 'dark' ? '#1b2330' : '#f0f6ff',
      },
      '& .markdown-docs-tab-input:focus-visible + .markdown-docs-tab-label': {
        outline: `2px solid ${theme.palette.link}`,
        outlineOffset: -2,
      },
      '& .markdown-docs-tab-content': {
        display: 'none',
        width: '100%',
        padding: theme.spacing(0, 1.5),
        boxSizing: 'border-box',
      },
      '& .markdown-docs-tab-input:checked + .markdown-docs-tab-label + .markdown-docs-tab-content':
        {
          display: 'block',
        },
      '& .markdown-docs-annotated-code': {
        margin: theme.spacing(1, 0),
      },
      '& .markdown-docs-annotated-code > .markdown-docs-code-block': {
        margin: 0,
      },
      '& .markdown-docs-annotated-code > pre': {
        margin: 0,
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      },
      '& .markdown-docs-annotated-code .markdown-docs-code-block > pre': {
        borderBottomLeftRadius: 0,
        borderBottomRightRadius: 0,
      },
      '& .markdown-docs-annotations': {
        margin: 0,
        padding: '0.5rem 0.75rem 0.5rem 2rem',
        border: `1px solid ${theme.palette.border}`,
        borderTop: 'none',
        borderBottomLeftRadius: 4,
        borderBottomRightRadius: 4,
        backgroundColor: theme.palette.background.paper,
        fontSize: '0.9em',
        '& li': {
          margin: theme.spacing(0.25, 0),
        },
      },
      '& .markdown-docs-annotation-marker': {
        display: 'inline-block',
        minWidth: '1.6em',
        marginRight: '0.4em',
        padding: '0 0.25em',
        borderRadius: 999,
        border: `1px solid ${theme.palette.border}`,
        backgroundColor: theme.palette.type === 'dark' ? '#2a2f3a' : '#eaeef2',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '0.8em',
        lineHeight: 1.4,
        textAlign: 'center',
      },
      '& .markdown-docs-code-title': {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '0.8em',
        padding: theme.spacing(0.5, 1),
        border: `1px solid ${theme.palette.border}`,
        borderBottom: 'none',
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        backgroundColor: theme.palette.type === 'dark' ? '#22252b' : '#eaeef2',
      },
      '& .markdown-docs-code-block > pre': {
        marginTop: 0,
        borderTopLeftRadius: 0,
        borderTopRightRadius: 0,
      },
      '& .markdown-docs-code-line': {
        display: 'block',
        minHeight: '1.4em',
      },
      '& .markdown-docs-code-line.hl': {
        backgroundColor:
          theme.palette.type === 'dark' ? 'rgba(187,128,9,0.25)' : '#fff8c5',
      },
      '& pre.linenos code, & pre.linenums code': {
        counterReset: 'markdown-docs-line',
      },
      '& pre.linenos .markdown-docs-code-line, & pre.linenums .markdown-docs-code-line':
        {
          counterIncrement: 'markdown-docs-line',
          position: 'relative',
          paddingLeft: '2.5em',
        },
      '& pre.linenos .markdown-docs-code-line::before, & pre.linenums .markdown-docs-code-line::before':
        {
          content: 'counter(markdown-docs-line)',
          position: 'absolute',
          left: 0,
          width: '1.8em',
          textAlign: 'right',
          color: theme.palette.textSubtle,
          userSelect: 'none',
        },
      '& pre.linewrap, & pre.linewrap code': {
        whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere',
      },
      '& .hljs-comment': {
        color: theme.palette.type === 'dark' ? '#8b949e' : '#6e7781',
        fontStyle: 'italic',
      },
      '& .hljs-keyword': {
        color: theme.palette.type === 'dark' ? '#ff7b72' : '#cf222e',
      },
      '& .hljs-string': {
        color: theme.palette.type === 'dark' ? '#a5d6ff' : '#0a3069',
      },
      '& .hljs-number, & .hljs-literal': {
        color: theme.palette.type === 'dark' ? '#79c0ff' : '#0550ae',
      },
      '& .hljs-title': {
        color: theme.palette.type === 'dark' ? '#d2a8ff' : '#8250df',
      },
      '& .hljs-built_in': {
        color: theme.palette.type === 'dark' ? '#ffa657' : '#953800',
      },
      '& .hljs-attr, & .hljs-variable': {
        color: theme.palette.type === 'dark' ? '#79c0ff' : '#0550ae',
      },
      '& .hljs-tag': {
        color: theme.palette.type === 'dark' ? '#7ee787' : '#116329',
      },
      '& .hljs-meta': {
        color: theme.palette.type === 'dark' ? '#8b949e' : '#57606a',
      },
      '& .hljs-context': {
        color: theme.palette.textSubtle,
      },
      '& .hljs-prompt': {
        color: theme.palette.type === 'dark' ? '#7ee787' : '#116329',
        fontWeight: 600,
        userSelect: 'none',
      },
      '& .hljs-output': {
        color: theme.palette.textSubtle,
      },
      '& .hljs-addition': {
        color: theme.palette.type === 'dark' ? '#aff5b4' : '#116329',
        backgroundColor:
          theme.palette.type === 'dark' ? 'rgba(46,160,67,0.25)' : '#dafbe1',
      },
      '& .hljs-deletion': {
        color: theme.palette.type === 'dark' ? '#ffdcd7' : '#82071e',
        backgroundColor:
          theme.palette.type === 'dark' ? 'rgba(248,81,73,0.25)' : '#ffebe9',
      },
      '& .markdown-docs-theorem-proof-algorithm': {
        margin: theme.spacing(1, 0),
        padding: theme.spacing(1, 1.5),
        borderLeft: `4px solid ${
          theme.palette.type === 'dark' ? '#58a6ff' : '#0969da'
        }`,
        borderRadius: 4,
        backgroundColor: theme.palette.type === 'dark' ? '#1b2330' : '#f0f6ff',
      },
      '& .markdown-docs-theorem-proof-algorithm.markdown-docs-proof': {
        borderLeftColor:
          theme.palette.type === 'dark' ? '#8b949e' : '#6e7781',
        backgroundColor: theme.palette.type === 'dark' ? '#22252b' : '#f6f8fa',
      },
      '& .markdown-docs-theorem-proof-algorithm.markdown-docs-algorithm': {
        borderLeftColor:
          theme.palette.type === 'dark' ? '#d2a8ff' : '#8250df',
        backgroundColor: theme.palette.type === 'dark' ? '#251d33' : '#f6f0ff',
      },
      '& .markdown-docs-mathblock-title': {
        fontWeight: 700,
        marginBottom: theme.spacing(0.5),
      },
      '& .markdown-docs-theorem-line': {
        minHeight: '1.4em',
      },
      '& .markdown-docs-theorem-math': {
        margin: theme.spacing(0.5, 0),
        overflowX: 'auto',
      },
      '& .markdown-docs-math': {
        margin: theme.spacing(1, 0),
        overflowX: 'auto',
      },
      '& .markdown-docs-math-inline': {
        display: 'inline',
        margin: 0,
        overflowX: 'visible',
      },
      '& .markdown-docs-math-display': {
        textAlign: 'center',
      },
      '& .markdown-docs-kroki img': {
        maxWidth: '100%',
      },
      '& .markdown-docs-slides': {
        display: 'flex',
        flexDirection: 'column',
        gap: theme.spacing(2),
        margin: theme.spacing(1.5, 0),
      },
      '& .markdown-docs-slide': {
        border: `1px solid ${theme.palette.border}`,
        borderRadius: 6,
        padding: theme.spacing(2),
        backgroundColor: theme.palette.background.paper,
        minHeight: 180,
        '& > :first-child': {
          marginTop: 0,
        },
        '& > :last-child': {
          marginBottom: 0,
        },
      },
      '& .markdown-docs-slide.lead': {
        textAlign: 'center',
      },
      '& .markdown-docs-snippet-error': {
        border: '1px solid #d32f2f',
        backgroundColor: '#fdecea',
        color: '#8b0000',
        borderRadius: 4,
        padding: '0.5rem 0.75rem',
        fontSize: '0.9em',
        margin: theme.spacing(1, 0),
      },
    },
  }),
  { name: 'MarkdownDocsBody' },
);

const schema = {
  ...defaultSchema,
  // Keep heading ids stable, so table-of-contents links and anchor links work.
  clobberPrefix: '',
  tagNames: Array.from(
    new Set([
      ...(defaultSchema.tagNames ?? []),
      'u',
      'progress',
      'label',
      'section',
      'article',
      'aside',
      'header',
      'footer',
      'main',
      'nav',
      'ruby',
      'rt',
      'rp',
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
      'iframe',
      'video',
      'audio',
      'source',
      'track',
      'svg',
      'g',
      'path',
      'circle',
      'ellipse',
      'rect',
      'line',
      'polyline',
      'polygon',
      'text',
      'tspan',
      'defs',
      'title',
      'desc',
      'linearGradient',
      'radialGradient',
      'stop',
      'symbol',
      'use',
      'clipPath',
      'mask',
      'pattern',
      'marker',
    ]),
  ),
  attributes: {
    ...defaultSchema.attributes,
    // Keep class names for code highlighting, addons and extension styles.
    '*': [
      ...(defaultSchema.attributes?.['*'] ?? []),
      'className',
      'data*',
      'viewBox',
      'xmlns',
      'fill',
      'fillRule',
      'fillOpacity',
      'stroke',
      'strokeWidth',
      'strokeLinecap',
      'strokeLinejoin',
      'strokeOpacity',
      'd',
      'cx',
      'cy',
      'r',
      'x',
      'y',
      'x1',
      'x2',
      'y1',
      'y2',
      'points',
      'transform',
      'rx',
      'ry',
      'opacity',
      'fontSize',
      'textAnchor',
      'role',
    ],
    img: ['src', 'longDesc', 'loading', 'decoding', 'srcSet', 'sizes'],
    iframe: [
      'src',
      'loading',
      'allow',
      'allowFullScreen',
      'frameBorder',
      'referrerPolicy',
      'sandbox',
    ],
    video: [
      'src',
      'controls',
      'poster',
      'loop',
      'muted',
      'autoplay',
      'playsInline',
      'preload',
    ],
    audio: ['src', 'controls', 'loop', 'muted', 'autoplay', 'preload'],
    source: ['src', 'type'],
    track: ['src', 'kind', 'srclang', 'default'],
    progress: ['value', 'max'],
    math: ['display', 'dir', 'xmlns'],
    mi: ['mathvariant'],
    mn: ['mathvariant'],
    mtext: ['mathvariant'],
    mo: [
      'fence',
      'separator',
      'lspace',
      'rspace',
      'stretchy',
      'symmetric',
      'largeop',
      'movablelimits',
      'accent',
      'form',
      'mathvariant',
    ],
    mfrac: ['linethickness'],
    mspace: ['width', 'height', 'depth'],
    mtable: ['columnalign', 'rowspacing', 'columnspacing'],
    mtd: ['columnalign', 'rowspan', 'columnspan'],
    mstyle: ['displaystyle', 'scriptlevel', 'mathvariant'],
    mover: ['accent'],
    munder: ['accentunder'],
    munderover: ['accent', 'accentunder'],
    menclose: ['notation'],
    annotation: ['encoding'],
    ol: ['type', 'start', 'className'],
    input: ['type', 'name', 'id', 'checked', 'disabled', 'className'],
    label: ['htmlFor', 'className'],
    // The default schema restricts li class names to `task-list-item`.
    li: ['className'],
  },
  protocols: {
    ...defaultSchema.protocols,
    src: [...(defaultSchema.protocols?.src ?? []), 'data'],
  },
  // The default schema forces inputs to be disabled checkboxes. Tabs and code
  // folding need enabled radio buttons and checkboxes.
  required: { ...defaultSchema.required, input: {} },
};

function isSafeSrcSet(value: string): boolean {
  if (/data:|javascript:|vbscript:|\\/i.test(value)) return false;
  return value.split(',').every(part => {
    const url = part.trim().split(/\s+/)[0];
    return Boolean(url) && isSafeMediaUrl(url);
  });
}

// `data:` sources are needed for safe inline images, such as Jupyter
// attachments. This pass removes unsafe `src` values from media tags after
// sanitizing.
function rehypeSafeMedia() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (!Array.isArray(node?.children)) return;
      node.children = node.children.filter((child: any) => {
        if (child?.type === 'element') {
          const tag = child.tagName;
          const src = child.properties?.src;
          if (tag === 'img') {
            if (!isSafeImageUrl(src)) return false;
            const srcSet = child.properties?.srcSet;
            if (typeof srcSet === 'string' && !isSafeSrcSet(srcSet)) {
              delete child.properties.srcSet;
            }
          }
          if (tag === 'iframe' && !isAbsoluteHttpUrl(src)) return false;
          if (tag === 'source' || tag === 'track') {
            if (!isSafeMediaUrl(src)) return false;
          }
          if (tag === 'video' || tag === 'audio') {
            if (src !== undefined && !isSafeMediaUrl(src)) return false;
            if (src === undefined) {
              const safeSource = (child.children ?? []).some(
                (sub: any) =>
                  sub?.type === 'element' &&
                  sub.tagName === 'source' &&
                  isSafeMediaUrl(sub.properties?.src),
              );
              if (!safeSource) return false;
            }
            const poster = child.properties?.poster;
            if (typeof poster === 'string' && !isSafeMediaUrl(poster)) {
              delete child.properties.poster;
            }
          }
        }
        walk(child);
        return true;
      });
    };
    walk(tree);
  };
}

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeMarkdownExtensions)
  .use(rehypeSanitize as any, schema as any)
  .use(rehypeSafeMedia as any)
  .use(rehypeStringify);

type MarkdownBodyProps = {
  content: string;
  entityRef?: string;
  sourcePath?: string;
  onSelectFile?: (path: string) => void;
};

const RELATIVE_URL_PATTERN = /(\s(?:href|src)=")([^"]*)(")/g;

function isRelativeUrl(value: string): boolean {
  return (
    !/^[a-z][a-z0-9+.-]*:/i.test(value) &&
    !value.startsWith('#') &&
    !value.startsWith('/')
  );
}

function splitTarget(value: string): { target: string; rest: string } {
  const hashIndex = value.indexOf('#');
  const queryIndex = value.indexOf('?');
  let cut = -1;
  if (hashIndex !== -1) cut = hashIndex;
  if (queryIndex !== -1 && (cut === -1 || queryIndex < cut)) cut = queryIndex;
  if (cut === -1) return { target: value, rest: '' };
  return { target: value.slice(0, cut), rest: value.slice(cut) };
}

function posixDirname(value: string): string {
  const parts = value.split('/');
  parts.pop();
  return parts.join('/') || '.';
}

function normalizePosix(value: string): string {
  const absolute = value.startsWith('/');
  const parts: string[] = [];
  for (const segment of value.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') {
      if (parts.length > 0 && parts[parts.length - 1] !== '..') {
        parts.pop();
      } else if (!absolute) {
        parts.push('..');
      }
      continue;
    }
    parts.push(segment);
  }
  const joined = parts.join('/');
  return absolute ? `/${joined}` : joined || '.';
}

function resolveRelativeUrls(
  html: string,
  entityRef?: string,
  sourcePath?: string,
): string {
  if (!entityRef || !sourcePath) return html;
  return html.replace(
    RELATIVE_URL_PATTERN,
    (match, prefix: string, value: string, suffix: string) => {
      if (!isRelativeUrl(value)) return match;
      const { target, rest } = splitTarget(value);
      const baseDir = posixDirname(sourcePath);
      const resolved = normalizePosix(`${baseDir}/${target}`);
      const newUrl = `/api/markdown-docs/content?entityRef=${encodeURIComponent(
        entityRef
      )}&path=${encodeURIComponent(resolved)}${rest}`;
      return `${prefix}${newUrl}${suffix}`;
    },
  );
}

export function MarkdownBody({
  content,
  entityRef,
  sourcePath,
  onSelectFile,
}: MarkdownBodyProps) {
  const classes = useStyles();

  function handleInternalLinkClick(event: ReactMouseEvent<HTMLDivElement>) {
    if (!onSelectFile) return;
    const anchor = (event.target as HTMLElement | null)?.closest('a');
    const href = anchor?.getAttribute('href');
    if (!href) return;
    let url: URL;
    try {
      url = new URL(href, 'http://localhost');
    } catch {
      return;
    }
    if (!/\/content$/.test(url.pathname)) return;
    const targetPath = url.searchParams.get('path');
    if (!targetPath || !/\.(md|mdx)$/i.test(targetPath)) return;
    event.preventDefault();
    onSelectFile(targetPath);
  }
  const html = useMemo(() => {
    const prepared = prepareMarkdown(content);
    return String(
      processor.processSync({
        value: prepared.markdown,
        data: prepared.data as any,
      }),
    );
  }, [content]);
  const finalHtml =
    entityRef && sourcePath
      ? resolveRelativeUrls(html, entityRef, sourcePath)
      : html;
  return (
    <div
      className={classes.root}
      onClick={onSelectFile ? handleInternalLinkClick : undefined}
      dangerouslySetInnerHTML={{ __html: finalHtml }}
    />
  );
}

export default MarkdownBody;
