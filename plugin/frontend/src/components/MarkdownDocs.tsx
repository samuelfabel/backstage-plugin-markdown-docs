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

  const entityRef = `${entity.kind}:${entity.metadata.namespace ?? 'default'}/${
    entity.metadata.name
  }`;

  const [files, setFiles] = useState<string[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [content, setContent] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | undefined>(undefined);



  const containerRef = useRef<HTMLDivElement>(null);

  // Load file tree
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    fetchApi
      .fetch(
        `plugin://markdown-docs/tree?entityRef=${encodeURIComponent(
          entityRef,
        )}`,
      )
      .then(async res => {
        if (!res.ok)
          throw new Error(`Could not load docs list (${res.status})`);
        const data = await res.json();
        if (cancelled) return;
        const list: string[] = Array.isArray(data.files) ? data.files : [];
        setFiles(list);
        setSelected(current => {
          if (list.length === 0) return '';
          if (list.includes(current)) return current;
          return list.includes('README.md') ? 'README.md' : list[0];
        });
      })
      .catch(e => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entityRef, fetchApi]);

  // Load selected file content
  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setLoading(true);
    setError(undefined);
    fetchApi
      .fetch(
        `plugin://markdown-docs/content?entityRef=${encodeURIComponent(
          entityRef,
        )}&path=${encodeURIComponent(selected)}`,
      )
      .then(async res => {
        if (!res.ok) throw new Error(`Could not load docs (${res.status})`);
        const text = await res.text();
        if (!cancelled) setContent(text);
      })
      .catch(e => {
        if (!cancelled) setError(e.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [entityRef, selected, fetchApi]);


  if (error) {
    return <p style={{ color: 'red' }}>{error}</p>;
  }
  if (loading && content === undefined && files.length === 0) {
    return <p>Loading documentation…</p>;
  }

  const contentAddons = addons.filter(a => a.location === 'Content');
  const settingsAddons = addons.filter(a => a.location === 'Settings');

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: '0.5rem',
          marginBottom: '0.5rem',
        }}
      >
        {settingsAddons.map(a => (
          <a.component
            key={a.name}
            containerRef={containerRef}
            content={content}
          />
        ))}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        {files.length > 1 && (
          <nav
            style={{
              minWidth: 200,
              borderRight: '1px solid #ddd',
              paddingRight: '1rem',
            }}
          >
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {files.map(f => (
                <li key={f} style={{ marginBottom: '0.25rem' }}>
                  <button
                    onClick={() => setSelected(f)}
                    style={{
                      background: f === selected ? '#eee' : 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                  >
                    {f}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div ref={containerRef} style={{ flex: 1 }}>
          {content !== undefined ? (
            <MarkdownBody
              content={content}
              entityRef={entityRef}
              sourcePath={selected}
              onSelectFile={setSelected}
            />
          ) : (
            <p>Loading…</p>
          )}
        </div>
      </div>

      {contentAddons.map(a => (
        <a.component
          key={a.name}
          containerRef={containerRef}
          content={content}
        />
      ))}
    </div>
  );
}

export default MarkdownDocs;
