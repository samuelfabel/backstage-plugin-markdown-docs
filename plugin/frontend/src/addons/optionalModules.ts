import {
  AddonPackageMissingError,
  type D2Constructor,
  type DbmlParser,
  type DrawioApi,
  type KatexApi,
  type LikeC4Api,
  type MathJaxApi,
  type MarkmapApi,
  type MdxEvaluate,
  type MermaidApi,
  type PlantUmlEncoder,
  type PlotApi,
  type VegaEmbed,
  type VizApi,
} from './optional';

function isMissingModule(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'MODULE_NOT_FOUND'
  );
}

function convertLoadError(
  error: unknown,
  addonName: string,
  packages: string[],
): unknown {
  if (isMissingModule(error)) {
    return new AddonPackageMissingError(addonName, packages);
  }
  return error;
}

// Each `import()` uses webpackMode "weak" and stays inside a try/catch block.
// The bundler then emits a chunk when the package is installed, and only warns
// when it is missing. A missing module rejects at runtime, so the catch block
// turns it into an install message.

export async function loadMermaid(): Promise<MermaidApi> {
  try {
    // @ts-ignore mermaid is an optional peer dependency
    const module = await import(/* webpackMode: "weak" */ 'mermaid');
    return module.default as MermaidApi;
  } catch (error) {
    throw convertLoadError(error, 'Mermaid', ['mermaid']);
  }
}

export async function loadAdditionalDiagramsMermaid(): Promise<MermaidApi> {
  try {
    // @ts-ignore mermaid is an optional peer dependency
    const module = await import(/* webpackMode: "weak" */ 'mermaid');
    return module.default as MermaidApi;
  } catch (error) {
    throw convertLoadError(error, 'AdditionalDiagrams', ['mermaid']);
  }
}

export async function loadKatex(): Promise<KatexApi> {
  try {
    // @ts-ignore katex is an optional peer dependency
    const [module] = await Promise.all([
      // @ts-ignore katex is an optional peer dependency
      import(/* webpackMode: "weak" */ 'katex'),
      // @ts-ignore the stylesheet belongs to the optional katex package
      import(/* webpackMode: "weak" */ 'katex/dist/katex.min.css'),
    ]);
    return (module.default ?? module) as KatexApi;
  } catch (error) {
    throw convertLoadError(error, 'KaTeX', ['katex']);
  }
}

export async function loadTheoremProofAlgorithmKatex(): Promise<KatexApi> {
  try {
    // @ts-ignore katex is an optional peer dependency
    const [module] = await Promise.all([
      // @ts-ignore katex is an optional peer dependency
      import(/* webpackMode: "weak" */ 'katex'),
      // @ts-ignore the stylesheet belongs to the optional katex package
      import(/* webpackMode: "weak" */ 'katex/dist/katex.min.css'),
    ]);
    return (module.default ?? module) as KatexApi;
  } catch (error) {
    throw convertLoadError(error, 'TheoremProofAlgorithm', ['katex']);
  }
}

export async function loadKatexMhchem(): Promise<KatexApi> {
  try {
    // @ts-ignore katex is an optional peer dependency
    const [module] = await Promise.all([
      // @ts-ignore katex is an optional peer dependency
      import(/* webpackMode: "weak" */ 'katex'),
      // @ts-ignore the mhchem extension belongs to the optional katex package
      import(/* webpackMode: "weak" */ 'katex/contrib/mhchem'),
      // @ts-ignore the stylesheet belongs to the optional katex package
      import(/* webpackMode: "weak" */ 'katex/dist/katex.min.css'),
    ]);
    return (module.default ?? module) as KatexApi;
  } catch (error) {
    throw convertLoadError(error, 'ChemistryMatrix', ['katex']);
  }
}

export async function loadPlantUmlEncoder(): Promise<PlantUmlEncoder> {
  try {
    // @ts-ignore plantuml-encoder is an optional peer dependency
    const encoder = await import(/* webpackMode: "weak" */ 'plantuml-encoder');
    return encoder as PlantUmlEncoder;
  } catch (error) {
    throw convertLoadError(error, 'PlantUML', ['plantuml-encoder']);
  }
}

export async function loadD2(): Promise<D2Constructor> {
  try {
    // @ts-ignore @d2lang/d2 is an optional peer dependency
    const { D2 } = await import(/* webpackMode: "weak" */ '@d2lang/d2');
    return D2 as D2Constructor;
  } catch (error) {
    throw convertLoadError(error, 'D2', ['@d2lang/d2']);
  }
}

export async function loadViz(): Promise<VizApi> {
  try {
    // @ts-ignore @viz-js/viz is an optional peer dependency
    const module = await import(/* webpackMode: "weak" */ '@viz-js/viz');
    return (await module.instance()) as VizApi;
  } catch (error) {
    throw convertLoadError(error, 'Graphviz', ['@viz-js/viz']);
  }
}

export async function loadVegaEmbed(): Promise<VegaEmbed> {
  try {
    // @ts-ignore vega-embed is an optional peer dependency
    const module = await import(/* webpackMode: "weak" */ 'vega-embed');
    return module.default as VegaEmbed;
  } catch (error) {
    throw convertLoadError(error, 'Vega', ['vega', 'vega-embed', 'vega-lite']);
  }
}

export async function loadMarkmap(): Promise<MarkmapApi> {
  try {
    // @ts-ignore @markmap/parse is an optional peer dependency
    const { parse } = await import(/* webpackMode: "weak" */ '@markmap/parse');
    // @ts-ignore @markmap/view is an optional peer dependency
    const { Markmap } = await import(/* webpackMode: "weak" */ '@markmap/view');
    return { parse, Markmap } as unknown as MarkmapApi;
  } catch (error) {
    throw convertLoadError(error, 'Markmap', [
      '@markmap/parse',
      '@markmap/view',
    ]);
  }
}

export async function loadDbmlParser(): Promise<DbmlParser> {
  try {
    // @ts-ignore @dbml/core is an optional peer dependency
    const { Parser } = await import(/* webpackMode: "weak" */ '@dbml/core');
    return Parser as DbmlParser;
  } catch (error) {
    throw convertLoadError(error, 'DBML', ['@dbml/core']);
  }
}

export async function loadMdxEvaluate(): Promise<MdxEvaluate> {
  try {
    // @ts-ignore @mdx-js/mdx is an optional peer dependency
    const mdx = await import(/* webpackMode: "weak" */ '@mdx-js/mdx');
    return mdx.evaluateSync as MdxEvaluate;
  } catch (error) {
    throw convertLoadError(error, 'MDX', ['@mdx-js/mdx']);
  }
}

export async function loadPlot(): Promise<PlotApi> {
  try {
    // @ts-ignore @observablehq/plot is an optional peer dependency
    const module = await import(/* webpackMode: "weak" */ '@observablehq/plot');
    return module as unknown as PlotApi;
  } catch (error) {
    throw convertLoadError(error, 'Plot', ['@observablehq/plot']);
  }
}

export async function loadDrawio(): Promise<DrawioApi> {
  try {
    // @ts-ignore @maxgraph/core is an optional peer dependency
    const maxgraph = await import(/* webpackMode: "weak" */ '@maxgraph/core');
    // @ts-ignore pako is an optional peer dependency
    const pako = await import(/* webpackMode: "weak" */ 'pako');
    return {
      Graph: maxgraph.Graph as unknown as DrawioApi['Graph'],
      ModelXmlSerializer: maxgraph.ModelXmlSerializer as unknown as DrawioApi['ModelXmlSerializer'],
      inflateRaw: (pako as any).inflateRaw as DrawioApi['inflateRaw'],
    };
  } catch (error) {
    throw convertLoadError(error, 'Drawio', ['@maxgraph/core', 'pako']);
  }
}

export async function loadLikeC4(): Promise<LikeC4Api> {
  try {
    const languageServices = await import(
      /* webpackMode: "weak" */ '@likec4/language-services/browser'
    );
    // @ts-ignore @likec4/diagram is an optional peer dependency
    const diagram = await import(/* webpackMode: "weak" */ '@likec4/diagram');
    return {
      fromSource: languageServices.fromSource as LikeC4Api['fromSource'],
      diagram: diagram as unknown as LikeC4Api['diagram'],
    };
  } catch (error) {
    throw convertLoadError(error, 'LikeC4', [
      '@likec4/language-services',
      '@likec4/diagram',
    ]);
  }
}

export async function loadMathJax(): Promise<MathJaxApi> {
  try {
    // @ts-ignore mathjax-full is an optional peer dependency
    const { mathjax } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/mathjax.js'
    );
    // @ts-ignore mathjax-full is an optional peer dependency
    const { TeX } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/input/tex.js'
    );
    // @ts-ignore mathjax-full is an optional peer dependency
    const { AllPackages } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/input/tex/AllPackages.js'
    );
    // @ts-ignore mathjax-full is an optional peer dependency
    const { SVG } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/output/svg.js'
    );
    // @ts-ignore mathjax-full is an optional peer dependency
    const { liteAdaptor } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/adaptors/liteAdaptor.js'
    );
    // @ts-ignore mathjax-full is an optional peer dependency
    const { RegisterHTMLHandler } = await import(
      /* webpackMode: "weak" */ 'mathjax-full/js/handlers/html.js'
    );
    const adaptor = liteAdaptor();
    RegisterHTMLHandler(adaptor);
    const document = mathjax.document('', {
      InputJax: new TeX({ packages: AllPackages }),
      OutputJax: new SVG({ fontCache: 'local' }),
    });
    return {
      render(tex: string) {
        const node = document.convert(tex, { display: true });
        return adaptor.outerHTML(node) as string;
      },
    };
  } catch (error) {
    throw convertLoadError(error, 'MathJax', ['mathjax-full']);
  }
}
