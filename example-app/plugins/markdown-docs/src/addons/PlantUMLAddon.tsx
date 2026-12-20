import React from 'react';
import { useCodeBlocks } from './dom';
import { loadPlantUmlEncoder } from './optionalModules';

/** PlantUML needs a Java server. Set this to your own server if the public one is blocked. */
export const PLANTUML_SERVER = 'https://www.plantuml.com/plantuml';

/** PlantUML answers a syntax error with a picture that holds this text. */
function isErrorSvg(svg: string): boolean {
  return /Syntax Error|An error has occured|Cannot find Graphviz/i.test(svg);
}

export function PlantUMLAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['plantuml', 'puml'],
    'plantuml',
    async (code, wrapper) => {
      const { encode } = await loadPlantUmlEncoder();
      const url = `${PLANTUML_SERVER}/svg/${encode(code)}`;

      // Read the picture to see the error text, then show it from a blob URL. An
      // <img> does not run scripts, so the server's SVG stays inert. A server
      // without CORS headers cannot be read; then the image loads on its own.
      const response = await fetch(url).catch(() => undefined);
      let objectUrl: string | undefined;
      let src = url;
      if (response) {
        const svg = await response.text();
        // A bad diagram comes back as an error status with the error picture.
        if (!response.ok || isErrorSvg(svg)) {
          throw new Error(
            `PlantUML could not draw this diagram (status ${response.status})`,
          );
        }
        objectUrl = URL.createObjectURL(
          new Blob([svg], { type: 'image/svg+xml' }),
        );
        src = objectUrl;
      }

      const img = document.createElement('img');
      img.alt = 'PlantUML diagram';
      img.style.maxWidth = '100%';
      img.src = src;
      wrapper.appendChild(img);
      await img.decode().finally(() => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      });
    },
  );

  return null;
}

export default PlantUMLAddon;
