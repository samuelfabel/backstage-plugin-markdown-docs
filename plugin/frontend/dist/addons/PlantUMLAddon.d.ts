import React from 'react';
/** PlantUML needs a Java server. Set this to your own server if the public one is blocked. */
export declare const PLANTUML_SERVER = "https://www.plantuml.com/plantuml";
export declare function PlantUMLAddon({ containerRef, content, }: {
    containerRef?: React.RefObject<HTMLElement>;
    content?: string;
}): null;
export default PlantUMLAddon;
