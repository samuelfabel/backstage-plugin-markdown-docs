import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import {
  AddonBlueprint,
  MarkdownDocsAddonsApiExtension,
} from './alpha';
import { MermaidAddon } from './addons/MermaidAddon';
import { CopyCodeAddon } from './addons/CopyCodeAddon';
import { TextSizeAddon } from './addons/TextSizeAddon';
import { KaTeXAddon } from './addons/KaTeXAddon';
import { PlantUMLAddon } from './addons/PlantUMLAddon';
import { D2Addon } from './addons/D2Addon';
import { GraphvizAddon } from './addons/GraphvizAddon';
import { VegaAddon } from './addons/VegaAddon';
import { AdmonitionsAddon } from './addons/AdmonitionsAddon';
import { MarkmapAddon } from './addons/MarkmapAddon';
import { DBMLAddon } from './addons/DBMLAddon';
import { MDXAddon } from './addons/MDXAddon';
import { CodeLanguagesAddon } from './addons/CodeLanguagesAddon';
import { DiffTerminalAddon } from './addons/DiffTerminalAddon';
import { ChemistryMatrixAddon } from './addons/ChemistryMatrixAddon';
import { TheoremProofAlgorithmAddon } from './addons/TheoremProofAlgorithmAddon';
import { AdditionalDiagramsAddon } from './addons/AdditionalDiagramsAddon';
import { StructurizrAddon } from './addons/StructurizrAddon';
import { PlotAddon } from './addons/PlotAddon';
import { DrawioAddon } from './addons/DrawioAddon';
import { LikeC4Addon } from './addons/LikeC4Addon';
import { MathJaxAddon } from './addons/MathJaxAddon';

const markdownDocsContent = EntityContentBlueprint.make({
  name: 'markdown-docs',
  params: {
    // TechDocs already uses 'docs'; keep a separate route to avoid a conflict.
    path: 'markdown-docs',
    title: 'Documentation',
    loader: () => import('./components/MarkdownDocs').then(m => <m.MarkdownDocs />),
  },
});

const mermaidAddon = AddonBlueprint.make({
  name: 'mermaid',
  params: { name: 'Mermaid', location: 'Content', component: MermaidAddon },
});

const copyCodeAddon = AddonBlueprint.make({
  name: 'copy-code',
  params: { name: 'CopyCode', location: 'Content', component: CopyCodeAddon },
});

const textSizeAddon = AddonBlueprint.make({
  name: 'text-size',
  params: { name: 'TextSize', location: 'Settings', component: TextSizeAddon },
});

const katexAddon = AddonBlueprint.make({
  name: 'katex',
  params: { name: 'KaTeX', location: 'Content', component: KaTeXAddon },
});

const plantumlAddon = AddonBlueprint.make({
  name: 'plantuml',
  params: { name: 'PlantUML', location: 'Content', component: PlantUMLAddon },
});

const d2Addon = AddonBlueprint.make({
  name: 'd2',
  params: { name: 'D2', location: 'Content', component: D2Addon },
});

const graphvizAddon = AddonBlueprint.make({
  name: 'graphviz',
  params: { name: 'Graphviz', location: 'Content', component: GraphvizAddon },
});

const vegaAddon = AddonBlueprint.make({
  name: 'vega',
  params: { name: 'Vega', location: 'Content', component: VegaAddon },
});

const admonitionsAddon = AddonBlueprint.make({
  name: 'admonitions',
  params: { name: 'Admonitions', location: 'Content', component: AdmonitionsAddon },
});

const markmapAddon = AddonBlueprint.make({
  name: 'markmap',
  params: { name: 'Markmap', location: 'Content', component: MarkmapAddon },
});

const dbmlAddon = AddonBlueprint.make({
  name: 'dbml',
  params: { name: 'DBML', location: 'Content', component: DBMLAddon },
});

const mdxAddon = AddonBlueprint.make({
  name: 'mdx',
  params: { name: 'MDX', location: 'Content', component: MDXAddon },
});

const codeLanguagesAddon = AddonBlueprint.make({
  name: 'code-languages',
  params: {
    name: 'CodeLanguages',
    location: 'Content',
    component: CodeLanguagesAddon,
  },
});

const diffTerminalAddon = AddonBlueprint.make({
  name: 'diff-terminal',
  params: {
    name: 'DiffTerminal',
    location: 'Content',
    component: DiffTerminalAddon,
  },
});

const chemistryMatrixAddon = AddonBlueprint.make({
  name: 'chemistry-matrix',
  params: {
    name: 'ChemistryMatrix',
    location: 'Content',
    component: ChemistryMatrixAddon,
  },
});

const theoremProofAlgorithmAddon = AddonBlueprint.make({
  name: 'theorem-proof-algorithm',
  params: {
    name: 'TheoremProofAlgorithm',
    location: 'Content',
    component: TheoremProofAlgorithmAddon,
  },
});

const additionalDiagramsAddon = AddonBlueprint.make({
  name: 'additional-diagrams',
  params: {
    name: 'AdditionalDiagrams',
    location: 'Content',
    component: AdditionalDiagramsAddon,
  },
});

const structurizrAddon = AddonBlueprint.make({
  name: 'structurizr',
  params: {
    name: 'Structurizr',
    location: 'Content',
    component: StructurizrAddon,
  },
});

const plotAddon = AddonBlueprint.make({
  name: 'plot',
  params: { name: 'Plot', location: 'Content', component: PlotAddon },
});

const drawioAddon = AddonBlueprint.make({
  name: 'drawio',
  params: { name: 'Drawio', location: 'Content', component: DrawioAddon },
});

const likec4Addon = AddonBlueprint.make({
  name: 'likec4',
  params: { name: 'LikeC4', location: 'Content', component: LikeC4Addon },
});

const mathjaxAddon = AddonBlueprint.make({
  name: 'mathjax',
  params: { name: 'MathJax', location: 'Content', component: MathJaxAddon },
});

const plugin = createFrontendPlugin({
  pluginId: 'markdown-docs',
  extensions: [
    markdownDocsContent as any,
    MarkdownDocsAddonsApiExtension as any,
    mermaidAddon as any,
    copyCodeAddon as any,
    textSizeAddon as any,
    katexAddon as any,
    plantumlAddon as any,
    d2Addon as any,
    graphvizAddon as any,
    vegaAddon as any,
    admonitionsAddon as any,
    markmapAddon as any,
    dbmlAddon as any,
    mdxAddon as any,
    codeLanguagesAddon as any,
    diffTerminalAddon as any,
    chemistryMatrixAddon as any,
    theoremProofAlgorithmAddon as any,
    additionalDiagramsAddon as any,
    structurizrAddon as any,
    plotAddon as any,
    drawioAddon as any,
    likec4Addon as any,
    mathjaxAddon as any,
  ],
});

export default plugin;
