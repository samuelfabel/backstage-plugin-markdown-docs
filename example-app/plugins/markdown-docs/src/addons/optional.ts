import type { ComponentType, ReactNode } from 'react';

/**
 * Thrown when an addon renderer package is not installed.
 *
 * The UI shows this message to the user, so it tells how to install the
 * missing package instead of only logging an error.
 */
export class AddonPackageMissingError extends Error {
  readonly addonName: string;
  readonly packages: string[];

  constructor(addonName: string, packages: string[]) {
    const names = packages.map(name => `"${name}"`).join(', ');
    const noun = packages.length > 1 ? 'packages' : 'package';
    const pronoun = packages.length > 1 ? 'them' : 'it';
    super(
      `The ${addonName} addon needs the ${names} ${noun}. Install ${pronoun} in your Backstage app with: yarn workspace app add ${packages.join(
        ' ',
      )}`,
    );
    this.name = 'AddonPackageMissingError';
    this.addonName = addonName;
    this.packages = packages;
  }
}

export type MermaidApi = {
  initialize(config?: Record<string, unknown>): void;
  render(id: string, text: string): Promise<{ svg: string }>;
};

export type KatexApi = {
  renderToString(tex: string, options?: Record<string, unknown>): string;
};

export type PlantUmlEncoder = {
  encode(text: string): string;
};

export type D2Instance = {
  renderSVG(code: string): Promise<string>;
  dispose(): void | Promise<void>;
};

export type D2Constructor = new () => D2Instance;

export type VizApi = {
  renderSVGElement(code: string): SVGElement;
};

export type VegaEmbed = (
  element: HTMLElement,
  spec: unknown,
  options?: Record<string, unknown>,
) => Promise<unknown>;

export type MarkmapApi = {
  parse: (code: string) => { root: unknown };
  Markmap: {
    create: (
      svg: SVGElement,
      root: unknown,
    ) => { fit(): void; destroy(): void };
  };
};

export type DbmlParser = {
  parse(code: string, dialect: string): unknown;
};

export type MdxEvaluate = (
  code: string,
  options?: Record<string, unknown>,
) => { default: ComponentType };

export type PlotApi = {
  plot(options: Record<string, unknown>): Element | null;
  [name: string]: unknown;
};

export type DrawioApi = {
  Graph: new (container: HTMLElement) => {
    setEnabled(enabled: boolean): void;
    model: unknown;
    getGraphBounds(): {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    destroy(): void;
  };
  ModelXmlSerializer: new (model: unknown) => {
    import(xml: string): void;
  };
  inflateRaw: (bytes: Uint8Array, options: { to: 'string' }) => string;
};

export type LikeC4Model = {
  views(): Iterable<{ id: string }>;
};

export type LikeC4Instance = {
  hasErrors(): boolean;
  getErrors(): Array<{ message?: string }>;
  layoutedModel(): Promise<LikeC4Model>;
  dispose(): Promise<void> | void;
};

export type LikeC4Api = {
  fromSource(code: string): Promise<LikeC4Instance>;
  diagram: {
    LikeC4ModelProvider: ComponentType<{
      likec4model: LikeC4Model;
      children?: ReactNode;
    }>;
    LikeC4View: ComponentType<Record<string, unknown>>;
  };
};

export type MathJaxApi = {
  render(tex: string): string;
};
