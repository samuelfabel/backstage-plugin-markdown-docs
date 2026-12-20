import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import IconButton from '@material-ui/core/IconButton';
import Tooltip from '@material-ui/core/Tooltip';
import CheckIcon from '@material-ui/icons/Check';
import FileCopyIcon from '@material-ui/icons/FileCopyOutlined';
import { codeText } from './dom';

const LABEL = 'Copy code';

function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState(LABEL);

  useEffect(() => {
    if (label === LABEL) return;
    const timer = window.setTimeout(() => setLabel(LABEL), 1500);
    return () => window.clearTimeout(timer);
  }, [label]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setLabel('Copied');
    } catch {
      setLabel('Copy failed');
    }
  };

  return (
    <Tooltip title={label}>
      <IconButton
        size="small"
        style={{ padding: 2 }}
        aria-label={label}
        onClick={copy}
      >
        {label === 'Copied' ? (
          <CheckIcon fontSize="small" />
        ) : (
          <FileCopyIcon fontSize="small" />
        )}
      </IconButton>
    </Tooltip>
  );
}

export function CopyCodeAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useEffect(() => {
    const container = containerRef?.current;
    if (!container) return;

    const roots: Array<{ unmount: () => void }> = [];

    for (const node of Array.from(container.querySelectorAll('pre'))) {
      const pre = node as HTMLPreElement;
      // A diagram addon hides its code block; do not add a button there.
      if (pre.style.display === 'none') continue;
      if (pre.querySelector('.markdown-docs-copy-btn')) continue;

      const host = document.createElement('span');
      host.className = 'markdown-docs-copy-btn';
      host.style.cssText = 'position:absolute;top:2px;right:2px;';
      pre.style.position = 'relative';
      pre.appendChild(host);

      const code = pre.querySelector('code');
      const text = code ? codeText(code) : pre.textContent ?? '';
      const root = createRoot(host);
      root.render(<CopyButton text={text} />);
      roots.push(root);
    }

    return () => roots.forEach(root => root.unmount());
  }, [containerRef, content]);

  return null;
}

export default CopyCodeAddon;
