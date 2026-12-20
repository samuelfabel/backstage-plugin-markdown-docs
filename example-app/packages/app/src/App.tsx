import { createApp } from '@backstage/frontend-defaults';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import markdownDocsPlugin from 'backstage-plugin-markdown-docs';
import drawioAddonModule from 'backstage-plugin-markdown-docs-drawio';
import likec4AddonModule from 'backstage-plugin-markdown-docs-likec4';
import { navModule } from './modules/nav';
import { homeModule } from './modules/home';

export default createApp({
  features: [
    catalogPlugin,
    navModule,
    homeModule,
    markdownDocsPlugin,
    drawioAddonModule,
    likec4AddonModule,
  ],
});
