type NotebookCell = {
  cell_type?: string;
  source?: string | string[];
  attachments?: Record<string, Record<string, string | string[]>>;
};

function cellSource(value: string | string[] | undefined): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.join('');
  return '';
}

const SAFE_ATTACHMENT_MIME = /^image\/(?:png|jpe?g|gif|webp)$/i;

function attachmentUri(mimes: Record<string, string | string[]>): string | null {
  const entry = Object.entries(mimes ?? {}).find(([mime]) =>
    SAFE_ATTACHMENT_MIME.test(mime),
  );
  if (!entry) return null;
  const [mime, raw] = entry;
  const data = (Array.isArray(raw) ? raw.join('') : String(raw ?? '')).trim();
  if (!/^[A-Za-z0-9+/=\s]+$/.test(data)) return null;
  return `data:${mime.toLowerCase()};base64,${data.replace(/\s+/g, '')}`;
}

export function isNotebookPath(path: string): boolean {
  return /\.ipynb$/i.test(path.split('?')[0]);
}

/**
 * Turns a Jupyter notebook into Markdown. Markdown cells become page content.
 * Cell attachments referenced as `attachment:name` become data URIs.
 */
export function notebookToMarkdown(raw: string): string {
  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return raw;
  }
  const cells: NotebookCell[] = Array.isArray(parsed?.cells)
    ? parsed.cells
    : [];
  const parts: string[] = [];
  for (const cell of cells) {
    if (cell?.cell_type !== 'markdown') continue;
    let content = cellSource(cell.source);
    for (const [name, mimes] of Object.entries(cell.attachments ?? {})) {
      const uri = attachmentUri(mimes);
      if (!uri) continue;
      content = content.split(`attachment:${name}`).join(uri);
    }
    if (content.trim()) parts.push(content.trim());
  }
  return parts.join('\n\n');
}
