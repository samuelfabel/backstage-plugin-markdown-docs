import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import IconButton from '@material-ui/core/IconButton';
import Tooltip from '@material-ui/core/Tooltip';
import CheckIcon from '@material-ui/icons/Check';
import FileCopyIcon from '@material-ui/icons/FileCopyOutlined';
const LABEL = 'Copy code';
function CopyButton({ text }) {
    const [label, setLabel] = useState(LABEL);
    useEffect(() => {
        if (label === LABEL)
            return;
        const timer = window.setTimeout(() => setLabel(LABEL), 1500);
        return () => window.clearTimeout(timer);
    }, [label]);
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setLabel('Copied');
        }
        catch {
            setLabel('Copy failed');
        }
    };
    return (_jsx(Tooltip, { title: label, children: _jsx(IconButton, { size: "small", style: { padding: 2 }, "aria-label": label, onClick: copy, children: label === 'Copied' ? _jsx(CheckIcon, { fontSize: "small" }) : _jsx(FileCopyIcon, { fontSize: "small" }) }) }));
}
export function CopyCodeAddon({ containerRef, content, }) {
    useEffect(() => {
        const container = containerRef?.current;
        if (!container)
            return;
        const roots = [];
        for (const node of Array.from(container.querySelectorAll('pre'))) {
            const pre = node;
            // A diagram addon hides its code block; do not add a button there.
            if (pre.style.display === 'none')
                continue;
            if (pre.querySelector('.markdown-docs-copy-btn'))
                continue;
            const host = document.createElement('span');
            host.className = 'markdown-docs-copy-btn';
            host.style.cssText = 'position:absolute;top:2px;right:2px;';
            pre.style.position = 'relative';
            pre.appendChild(host);
            const text = pre.querySelector('code')?.textContent ?? pre.textContent ?? '';
            const root = createRoot(host);
            root.render(_jsx(CopyButton, { text: text }));
            roots.push(root);
        }
        return () => roots.forEach(root => root.unmount());
    }, [containerRef, content]);
    return null;
}
export default CopyCodeAddon;
