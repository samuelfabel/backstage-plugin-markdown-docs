import { createBackendPlugin } from '@backstage/backend-plugin-api';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { coreServices } from '@backstage/backend-plugin-api';
import { createRouter } from './service/router';

export const markdownDocsPlugin = createBackendPlugin({
  pluginId: 'markdown-docs',
  register(reg) {
    reg.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        catalog: catalogServiceRef,
        urlReader: coreServices.urlReader,
        logger: coreServices.logger,
        auth: coreServices.auth,
      },
      async init({ httpRouter, catalog, urlReader, logger, auth }) {
        httpRouter.use(
          await createRouter({
            catalog,
            urlReader,
            logger,
            auth,
          }),
        );
      },
    });
  },
});

export default markdownDocsPlugin;
