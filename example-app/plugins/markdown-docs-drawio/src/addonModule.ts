import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { AddonBlueprint } from 'backstage-plugin-markdown-docs';
import { DrawioAddon } from './DrawioAddon';

export const drawioAddonModule = createFrontendModule({
  pluginId: 'markdown-docs',
  extensions: [
    AddonBlueprint.make({
      name: 'drawio',
      params: { name: 'Drawio', location: 'Content', component: DrawioAddon },
    }),
  ],
});

export default drawioAddonModule;
