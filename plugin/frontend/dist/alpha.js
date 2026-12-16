import { createApiRef } from '@backstage/core-plugin-api';
import { createExtensionBlueprint, createExtensionDataRef, createExtensionInput, ApiBlueprint, } from '@backstage/frontend-plugin-api';
/** Locations where markdown-docs addons may be rendered. */
export const MarkdownDocsAddonLocations = {
    /** Addons added to the settings menu / toolbar. */
    Settings: 'Settings',
    /** Virtual location: addons that mutate the rendered markdown DOM. Return null on render. */
    Content: 'Content',
};
const markdownDocsAddonDataRef = createExtensionDataRef().with({
    id: 'markdown-docs.addon',
});
/** Blueprint used to register a markdown-docs addon (new frontend system). */
export const AddonBlueprint = createExtensionBlueprint({
    kind: 'addon',
    attachTo: { id: 'api:markdown-docs/addons', input: 'addons' },
    output: [markdownDocsAddonDataRef],
    factory: (params) => [markdownDocsAddonDataRef(params)],
    dataRefs: {
        addon: markdownDocsAddonDataRef,
    },
});
export const markdownDocsAddonsApiRef = createApiRef({
    id: 'plugin.markdown-docs.addons',
});
export const MarkdownDocsAddonsApiExtension = ApiBlueprint.makeWithOverrides({
    name: 'addons',
    inputs: { addons: createExtensionInput([AddonBlueprint.dataRefs.addon]) },
    factory(originalFactory, { inputs }) {
        const addons = inputs.addons.map((output) => output.get(AddonBlueprint.dataRefs.addon));
        return originalFactory((defineParams) => defineParams({
            api: markdownDocsAddonsApiRef,
            deps: {},
            factory: () => ({ getAddons: () => addons }),
        }));
    },
});
