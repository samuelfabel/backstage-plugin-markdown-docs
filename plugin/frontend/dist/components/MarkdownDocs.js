import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useEntity } from '@backstage/plugin-catalog-react';
import { useApi, fetchApiRef } from '@backstage/core-plugin-api';
import { markdownDocsAddonsApiRef } from '../alpha';
import { MarkdownBody } from './MarkdownBody';
export function MarkdownDocs() {
    const { entity } = useEntity();
    const fetchApi = useApi(fetchApiRef);
    const addonsApi = useApi(markdownDocsAddonsApiRef);
    const addons = addonsApi.getAddons();
    const entityRef = `${entity.kind}:${entity.metadata.namespace ?? 'default'}/${entity.metadata.name}`;
    const [files, setFiles] = useState([]);
    const [selected, setSelected] = useState('');
    const [content, setContent] = useState(undefined);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(undefined);
    const containerRef = useRef(null);
    // Load file tree
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(undefined);
        fetchApi
            .fetch(`/api/markdown-docs/tree?entityRef=${encodeURIComponent(entityRef)}`)
            .then(async (res) => {
            if (!res.ok)
                throw new Error(`Could not load docs list (${res.status})`);
            const data = await res.json();
            if (cancelled)
                return;
            const list = Array.isArray(data.files) ? data.files : [];
            setFiles(list);
            setSelected(current => {
                if (list.length === 0)
                    return '';
                if (list.includes(current))
                    return current;
                return list.includes('README.md') ? 'README.md' : list[0];
            });
        })
            .catch(e => {
            if (!cancelled)
                setError(e.message);
        })
            .finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [entityRef, fetchApi]);
    // Load selected file content
    useEffect(() => {
        if (!selected)
            return;
        let cancelled = false;
        setLoading(true);
        setError(undefined);
        fetchApi
            .fetch(`/api/markdown-docs/content?entityRef=${encodeURIComponent(entityRef)}&path=${encodeURIComponent(selected)}`)
            .then(async (res) => {
            if (!res.ok)
                throw new Error(`Could not load docs (${res.status})`);
            const text = await res.text();
            if (!cancelled)
                setContent(text);
        })
            .catch(e => {
            if (!cancelled)
                setError(e.message);
        })
            .finally(() => {
            if (!cancelled)
                setLoading(false);
        });
        return () => {
            cancelled = true;
        };
    }, [entityRef, selected, fetchApi]);
    if (error) {
        return _jsx("p", { style: { color: 'red' }, children: error });
    }
    if (loading && content === undefined && files.length === 0) {
        return _jsx("p", { children: "Loading documentation\u2026" });
    }
    const contentAddons = addons.filter(a => a.location === 'Content');
    const settingsAddons = addons.filter(a => a.location === 'Settings');
    return (_jsxs("div", { children: [_jsx("div", { style: { display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginBottom: '0.5rem' }, children: settingsAddons.map(a => (_jsx(a.component, { containerRef: containerRef, content: content }, a.name))) }), _jsxs("div", { style: { display: 'flex', gap: '1rem' }, children: [files.length > 1 && (_jsx("nav", { style: { minWidth: 200, borderRight: '1px solid #ddd', paddingRight: '1rem' }, children: _jsx("ul", { style: { listStyle: 'none', padding: 0 }, children: files.map(f => (_jsx("li", { style: { marginBottom: '0.25rem' }, children: _jsx("button", { onClick: () => setSelected(f), style: {
                                        background: f === selected ? '#eee' : 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        textAlign: 'left',
                                        width: '100%',
                                    }, children: f }) }, f))) }) })), _jsx("div", { ref: containerRef, style: { flex: 1 }, children: content !== undefined ? _jsx(MarkdownBody, { content: content }) : _jsx("p", { children: "Loading\u2026" }) })] }), contentAddons.map(a => (_jsx(a.component, { containerRef: containerRef, content: content }, a.name)))] }));
}
export default MarkdownDocs;
