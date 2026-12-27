import React from "react";
import { useCodeBlocks } from "./dom";
import { setSanitizedHtml } from "./sanitize";
import { loadMathJax } from "./optionalModules";

let mathJaxPromise: ReturnType<typeof loadMathJax> | undefined;

function getMathJax() {
  if (!mathJaxPromise) {
    mathJaxPromise = loadMathJax();
  }
  return mathJaxPromise;
}

export function MathJaxAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  // Full TeX math: ```mathjax fenced blocks, rendered to SVG by MathJax.
  useCodeBlocks(
    containerRef,
    content,
    ["mathjax"],
    "mathjax",
    async (code, wrapper) => {
      const mathJax = await getMathJax();
      const output = mathJax.render(code);
      // MathJax prints a TeX error as a merror node instead of throwing.
      if (output.includes("merror") || output.includes("data-mjx-error")) {
        throw new Error("MathJax could not parse the TeX input");
      }
      setSanitizedHtml(wrapper, output);
    }
  );

  return null;
}

export default MathJaxAddon;
