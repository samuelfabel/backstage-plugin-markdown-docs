import React from 'react';
import { ComponentType } from 'react';
/** Locations where markdown-docs addons may be rendered. */
export declare const MarkdownDocsAddonLocations: {
    /** Addons added to the settings menu / toolbar. */
    readonly Settings: "Settings";
    /** Virtual location: addons that mutate the rendered markdown DOM. Return null on render. */
    readonly Content: "Content";
};
export type MarkdownDocsAddonLocation = (typeof MarkdownDocsAddonLocations)[keyof typeof MarkdownDocsAddonLocations];
export type MarkdownDocsAddonComponentProps = {
    containerRef?: React.RefObject<HTMLElement>;
    content?: string;
};
export type MarkdownDocsAddonOptions = {
    name: string;
    location: MarkdownDocsAddonLocation;
    component: ComponentType<MarkdownDocsAddonComponentProps>;
};
/** Blueprint used to register a markdown-docs addon (new frontend system). */
export declare const AddonBlueprint: import("@backstage/frontend-plugin-api").ExtensionBlueprint<{
    kind: "addon";
    params: MarkdownDocsAddonOptions;
    output: import("@backstage/frontend-plugin-api").ExtensionDataRef<MarkdownDocsAddonOptions, "markdown-docs.addon", {}>;
    inputs: {};
    config: {};
    configInput: {};
    dataRefs: {
        addon: import("@backstage/frontend-plugin-api").ConfigurableExtensionDataRef<MarkdownDocsAddonOptions, "markdown-docs.addon", {}>;
    };
}>;
export type MarkdownDocsAddonsApi = {
    getAddons: () => MarkdownDocsAddonOptions[];
};
export declare const markdownDocsAddonsApiRef: import("@backstage/frontend-plugin-api").ApiRef<MarkdownDocsAddonsApi>;
export declare const MarkdownDocsAddonsApiExtension: import("@backstage/frontend-plugin-api").OverridableExtensionDefinition<{
    config: {};
    configInput: {};
    output: import("@backstage/frontend-plugin-api").ExtensionDataRef<import("@backstage/frontend-plugin-api").ApiFactory<unknown, unknown, {
        [x: string]: unknown;
    }>, "core.api.factory", {}>;
    inputs: {
        addons: import("@backstage/frontend-plugin-api").ExtensionInput<import("@backstage/frontend-plugin-api").ConfigurableExtensionDataRef<MarkdownDocsAddonOptions, "markdown-docs.addon", {}>, {
            singleton: false;
            optional: false;
            internal: false;
        }>;
    };
    kind: "api";
    name: "addons";
    params: <TApi, TImpl extends TApi, TDeps extends { [name in string]: unknown; }>(params: import("@backstage/frontend-plugin-api").ApiFactory<TApi, TImpl, TDeps>) => import("@backstage/frontend-plugin-api").ExtensionBlueprintParams<import("@backstage/frontend-plugin-api").ApiFactory>;
}>;
