import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
  useCodeBlocks,
  type MarkdownDocsAddonComponentProps,
} from 'backstage-plugin-markdown-docs';

function withDefaultView(code: string): string {
  if (/\bviews\s*\{/.test(code)) return code;
  return `${code}\nviews {\n  view index {\n    include *\n  }\n}\n`;
}

export function LikeC4Addon({
  containerRef,
  content,
}: MarkdownDocsAddonComponentProps) {
  const roots = useRef<Root[]>([]);

  useEffect(() => {
    return () => {
      roots.current.forEach(root => root.unmount());
      roots.current = [];
    };
  }, [content]);

  useCodeBlocks(
    containerRef,
    content,
    ['likec4'],
    'likec4',
    async (code, wrapper) => {
      const [{ fromSource }, diagram] = await Promise.all([
        import('@likec4/language-services/browser'),
        import('@likec4/diagram'),
      ]);

      const likec4 = await fromSource(withDefaultView(code));
      let model: Awaited<ReturnType<typeof likec4.layoutedModel>>;
      try {
        if (likec4.hasErrors()) {
          const messages = likec4
            .getErrors()
            .map((error: any) => error.message)
            .filter(Boolean)
            .join('; ');
          throw new Error(messages || 'Invalid LikeC4 model');
        }
        model = await likec4.layoutedModel();
      } finally {
        await likec4.dispose();
      }

      const views = [...model.views()];
      if (views.length === 0) throw new Error('No views in this LikeC4 block');
      const viewId = views.find(view => view.id === 'index')?.id ?? views[0].id;

      if (!wrapper.isConnected) return;
      wrapper.textContent = '';
      wrapper.style.cssText = 'width:100%;';

      const root = createRoot(wrapper);
      try {
        const { LikeC4ModelProvider, LikeC4View } = diagram;
        root.render(
          <LikeC4ModelProvider likec4model={model}>
            <LikeC4View
              viewId={viewId}
              pannable={false}
              zoomable={false}
              controls={false}
              browser
              style={{ width: '100%' }}
            />
          </LikeC4ModelProvider>,
        );
        roots.current.push(root);
      } catch (error) {
        root.unmount();
        throw error;
      }
    },
  );

  return null;
}

export default LikeC4Addon;
