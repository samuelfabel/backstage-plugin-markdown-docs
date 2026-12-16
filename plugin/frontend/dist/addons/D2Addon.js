import { useCodeBlocks } from './dom';
export function D2Addon({ containerRef, content, }) {
    useCodeBlocks(containerRef, content, ['d2'], 'd2', async (code, wrapper) => {
        const { D2 } = await import('@d2lang/d2');
        const d2 = new D2();
        try {
            const svg = await d2.renderSVG(code);
            if (!wrapper.isConnected)
                return;
            wrapper.innerHTML = svg;
            // Use the viewBox width as the native size, so a small diagram is not
            // stretched to the page width.
            const element = wrapper.querySelector('svg');
            if (element) {
                const { width } = element.viewBox.baseVal;
                if (width > 0)
                    element.style.width = `${width}px`;
                element.style.maxWidth = '100%';
                element.style.height = 'auto';
            }
        }
        finally {
            await d2.dispose();
        }
    });
    return null;
}
export default D2Addon;
