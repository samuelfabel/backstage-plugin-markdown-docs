import React from 'react';
import { ComponentType } from 'react';
import { createApiRef } from '@backstage/core-plugin-api';
import {
  createExtensionBlueprint,
  createExtensionDataRef,
  createExtensionInput,
  ApiBlueprint,
} from '@backstage/frontend-plugin-api';

/** Locations where markdown-docs addons may be rendered. */
export const MarkdownDocsAddonLocations = {
  /** Addons added to the settings menu / toolbar. */
  Settings: 'Settings',
  /** Virtual location: addons that mutate the rendered markdown DOM. Return null on render. */
  Content: 'Content',
} as const;

export type MarkdownDocsAddonLocation =
  (typeof MarkdownDocsAddonLocations)[keyof typeof MarkdownDocsAddonLocations];

export type MarkdownDocsAddonComponentProps = {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
};

export type MarkdownDocsAddonOptions = {
  name: string;
  location: MarkdownDocsAddonLocation;
  component: ComponentType<MarkdownDocsAddonComponentProps>;
};

const markdownDocsAddonDataRef = createExtensionDataRef<MarkdownDocsAddonOptions>().with({
  id: 'markdown-docs.addon',
});

/** Blueprint used to register a markdown-docs addon (new frontend system). */
export const AddonBlueprint = createExtensionBlueprint({
  kind: 'addon',
  attachTo: { id: 'api:markdown-docs/addons', input: 'addons' },
  output: [markdownDocsAddonDataRef],
  factory: (params: MarkdownDocsAddonOptions) => [markdownDocsAddonDataRef(params)],
  dataRefs: {
    addon: markdownDocsAddonDataRef,
  },
});

export type MarkdownDocsAddonsApi = {
  getAddons: () => MarkdownDocsAddonOptions[];
};

export const markdownDocsAddonsApiRef = createApiRef<MarkdownDocsAddonsApi>({
  id: 'plugin.markdown-docs.addons',
});

export const MarkdownDocsAddonsApiExtension = ApiBlueprint.makeWithOverrides({
  name: 'addons',
  inputs: { addons: createExtensionInput([AddonBlueprint.dataRefs.addon]) },
  factory(originalFactory: any, { inputs }: any) {
    const addons = (inputs.addons as any[]).map((output: any) =>
      output.get(AddonBlueprint.dataRefs.addon),
    );
    return (originalFactory as any)((defineParams: any) =>
      defineParams({
        api: markdownDocsAddonsApiRef,
        deps: {},
        factory: () => ({ getAddons: () => addons }),
      }),
    );
  },
});