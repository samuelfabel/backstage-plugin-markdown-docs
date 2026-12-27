import type { MarkdownDocsAddonComponentProps } from '../alpha';
import { useCodeBlocks } from './dom';
import { setSanitizedHtml } from './sanitize';
import type { DrawioApi } from './optional';
import { loadDrawio } from './optionalModules';

function parseXml(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('Invalid drawio XML');
  }
  return doc;
}

async function inflateDiagram(
  value: string,
  inflateRaw: DrawioApi['inflateRaw'],
): Promise<string> {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return decodeURIComponent(inflateRaw(bytes, { to: 'string' }));
}

/**
 * Returns the mxGraphModel XML for the first page of a draw.io block.
 * Accepts plain mxGraphModel XML, plain mxfile XML, and compressed mxfile pages.
 */
async function graphModelXml(
  code: string,
  inflateRaw: DrawioApi['inflateRaw'],
): Promise<string> {
  const text = code.trim();
  if (!text) throw new Error('Empty drawio block');

  const doc = parseXml(text);
  const root = doc.documentElement;
  const serializer = new XMLSerializer();
  if (root.tagName === 'mxGraphModel') {
    return serializer.serializeToString(root);
  }

  if (root.tagName === 'mxfile') {
    const diagram = root.getElementsByTagName('diagram')[0];
    if (!diagram) throw new Error('No diagram page in drawio XML');
    const model = diagram.getElementsByTagName('mxGraphModel')[0];
    if (model) return serializer.serializeToString(model);

    const payload = (diagram.textContent ?? '').trim();
    if (!payload) throw new Error('Empty drawio diagram page');
    const decodedDoc = parseXml(await inflateDiagram(payload, inflateRaw));
    const decodedModel = decodedDoc.documentElement;
    if (decodedModel?.tagName !== 'mxGraphModel') {
      throw new Error('Unsupported drawio diagram page');
    }
    return serializer.serializeToString(decodedModel);
  }

  throw new Error('Expected mxGraphModel or mxfile XML');
}

export function DrawioAddon({
  containerRef,
  content,
}: MarkdownDocsAddonComponentProps) {
  useCodeBlocks(
    containerRef,
    content,
    ['drawio'],
    'drawio',
    async (code, wrapper) => {
      const { Graph, ModelXmlSerializer, inflateRaw } = await loadDrawio();
      const modelXml = await graphModelXml(code, inflateRaw);
      if (!wrapper.isConnected) return;

      const container = document.createElement('div');
      container.style.cssText = 'width:100%;';
      wrapper.appendChild(container);

      const graph = new Graph(container);
      try {
        graph.setEnabled(false);
        new ModelXmlSerializer(graph.model).import(modelXml);

        const svg = container.querySelector('svg');
        const bounds = graph.getGraphBounds();
        if (!svg || !(bounds.width > 0 && bounds.height > 0)) {
          throw new Error('drawio block has no diagram content');
        }

        const padding = 8;
        const width = Math.ceil(bounds.width + padding * 2);
        const height = Math.ceil(bounds.height + padding * 2);
        svg.setAttribute(
          'viewBox',
          `${bounds.x - padding} ${bounds.y - padding} ${width} ${height}`,
        );
        svg.removeAttribute('width');
        svg.removeAttribute('height');
        svg.style.cssText = `display:block;width:${width}px;max-width:100%;height:auto;`;
        // Keep only the static SVG. The graph owns event listeners, so destroy it.
        setSanitizedHtml(wrapper, svg.outerHTML);
      } finally {
        graph.destroy();
      }
    },
  );

  return null;
}

export default DrawioAddon;
