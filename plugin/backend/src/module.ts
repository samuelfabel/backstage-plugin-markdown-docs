import { createBackendModule } from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { searchIndexRegistryExtensionPoint } from '@backstage/plugin-search-backend-node/alpha';
import { coreServices } from '@backstage/backend-plugin-api';
import { MarkdownDocsCollatorFactory } from './collator';

const markdownDocsSearchModule = createBackendModule({
  pluginId: 'search',
  moduleId: 'markdown-docs-collator',
  register(env) {
    env.registerInit({
      deps: {
        logger: coreServices.logger,
        auth: coreServices.auth,
        urlReader: coreServices.urlReader,
        catalog: catalogServiceRef,
        scheduler: coreServices.scheduler,
        indexRegistry: searchIndexRegistryExtensionPoint,
      },
      async init({ logger, auth, urlReader, catalog, scheduler, indexRegistry }) {
        const schedule = {
          frequency: { minutes: 10 },
          timeout: { minutes: 15 },
          initialDelay: { seconds: 3 },
        };
        indexRegistry.addCollator({
          schedule: scheduler.createScheduledTaskRunner(schedule),
          factory: new MarkdownDocsCollatorFactory({
            catalog,
            urlReader,
            auth,
            logger,
          }),
        });
      },
    });
  },
});

export default markdownDocsSearchModule;