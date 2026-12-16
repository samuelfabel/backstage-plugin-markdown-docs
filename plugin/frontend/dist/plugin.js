import { jsx as _jsx } from "react/jsx-runtime";
import { createFrontendPlugin } from '@backstage/frontend-plugin-api';
import { EntityContentBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { AddonBlueprint, MarkdownDocsAddonsApiExtension, } from './alpha';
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
const markdownDocsContent = EntityContentBlueprint.make({
    name: 'markdown-docs',
    params: {
        // TechDocs already uses 'docs'; keep a separate route to avoid a conflict.
        path: 'markdown-docs',
        title: 'Documentation',
        loader: () => import('./components/MarkdownDocs').then(m => _jsx(m.MarkdownDocs, {})),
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
const plugin = createFrontendPlugin({
    pluginId: 'markdown-docs',
    extensions: [
        markdownDocsContent,
        MarkdownDocsAddonsApiExtension,
        mermaidAddon,
        copyCodeAddon,
        textSizeAddon,
        katexAddon,
        plantumlAddon,
        d2Addon,
        graphvizAddon,
        vegaAddon,
        admonitionsAddon,
        markmapAddon,
        dbmlAddon,
        mdxAddon,
    ],
});
export default plugin;
