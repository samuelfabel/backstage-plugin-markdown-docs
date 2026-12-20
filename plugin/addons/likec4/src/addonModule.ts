import { createFrontendModule } from '@backstage/frontend-plugin-api';
import { AddonBlueprint } from 'backstage-plugin-markdown-docs';
import { LikeC4Addon } from './LikeC4Addon';

export const likec4AddonModule = createFrontendModule({
  pluginId: 'markdown-docs',
  extensions: [
    AddonBlueprint.make({
      name: 'likec4',
      params: { name: 'LikeC4', location: 'Content', component: LikeC4Addon },
    }),
  ],
});

export default likec4AddonModule;
