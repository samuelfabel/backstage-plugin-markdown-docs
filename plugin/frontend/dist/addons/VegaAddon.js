import { useCodeBlocks } from './dom';
export function VegaAddon({ containerRef, content, }) {
    useCodeBlocks(containerRef, content, ['vega', 'vega-lite'], 'vega', async (code, wrapper) => {
        const spec = JSON.parse(code);
        const { default: embed } = await import('vega-embed');
        wrapper.textContent = '';
        await embed(wrapper, spec, { actions: false, renderer: 'svg' });
    });
    return null;
}
export default VegaAddon;
