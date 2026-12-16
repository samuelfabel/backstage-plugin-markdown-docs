import { jsx as _jsx } from "react/jsx-runtime";
import { useMemo } from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
/**
 * Renders Markdown to sanitized HTML.
 *
 * The HTML goes into React with `dangerouslySetInnerHTML`, so React never
 * reconciles the nodes inside. Addons can add and remove elements there
 * without breaking the page. The `language-*` class on fenced code blocks is
 * kept, because the addons use it to find their blocks.
 */
const useStyles = makeStyles(theme => ({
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
    },
}), { name: 'MarkdownDocsBody' });
const schema = {
    ...defaultSchema,
    attributes: {
        ...defaultSchema.attributes,
        // Keep the language class so addons can find fenced code blocks.
        code: [...(defaultSchema.attributes?.code ?? []), ['className']],
        span: [...(defaultSchema.attributes?.span ?? []), ['className']],
    },
};
const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitize, schema)
    .use(rehypeStringify);
export function MarkdownBody({ content }) {
    const classes = useStyles();
    const html = useMemo(() => String(processor.processSync(content)), [content]);
    return _jsx("div", { className: classes.root, dangerouslySetInnerHTML: { __html: html } });
}
export default MarkdownBody;
