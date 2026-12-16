declare module 'plantuml-encoder' {
  export function encode(text: string): string;
  export function decode(text: string): string;
  const m: { encode: (t: string) => string; decode: (t: string) => string };
  export default m;
}
