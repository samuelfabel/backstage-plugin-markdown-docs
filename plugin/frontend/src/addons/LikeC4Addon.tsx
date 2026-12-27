import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import type { MarkdownDocsAddonComponentProps } from "../alpha";
import { useCodeBlocks } from "./dom";
import { loadLikeC4 } from "./optionalModules";
import { sanitizeAddonElement } from "./sanitize";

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
      roots.current.forEach((root) => root.unmount());
      roots.current = [];
    };
  }, [content]);

  useCodeBlocks(
    containerRef,
    content,
    ["likec4"],
    "likec4",
    async (code, wrapper) => {
      const { fromSource, diagram } = await loadLikeC4();

      const likec4 = await fromSource(withDefaultView(code));
      let model: Awaited<ReturnType<typeof likec4.layoutedModel>>;
      try {
        if (likec4.hasErrors()) {
          const messages = likec4
            .getErrors()
            .map((error) => error.message)
            .filter(Boolean)
            .join("; ");
          throw new Error(messages || "Invalid LikeC4 model");
        }
        model = await likec4.layoutedModel();
      } finally {
        await likec4.dispose();
      }

      const views = [...model.views()];
      if (views.length === 0) throw new Error("No views in this LikeC4 block");
      const viewId =
        views.find((view) => view.id === "index")?.id ?? views[0].id;

      if (!wrapper.isConnected) return;
      wrapper.textContent = "";
      wrapper.style.cssText = "width:100%;";

      const root = createRoot(wrapper);
      try {
        const { LikeC4ModelProvider, LikeC4View } = diagram;
        flushSync(() => {
          root.render(
            <LikeC4ModelProvider likec4model={model}>
              <LikeC4View
                viewId={viewId}
                pannable={false}
                zoomable={false}
                controls={false}
                browser
                style={{ width: "100%" }}
              />
            </LikeC4ModelProvider>
          );
        });
        // LikeC4 sizes its view host with a light-DOM <style> rule, which the
        // sanitizer removes. Move that rule's declarations to the host's
        // inline style first so the sanitizer can check them as normal CSS.
        const view = wrapper.querySelector<HTMLElement>(".likec4-view");
        const layoutStyle = wrapper.querySelector<HTMLStyleElement>("style");
        const layoutRule = layoutStyle?.sheet?.cssRules[0];
        if (view && layoutRule && "style" in layoutRule) {
          view.style.cssText = (layoutRule as CSSStyleRule).style.cssText;
        }
        sanitizeAddonElement(wrapper);
        roots.current.push(root);
      } catch (error) {
        root.unmount();
        throw error;
      }
    }
  );

  return null;
}

export default LikeC4Addon;
