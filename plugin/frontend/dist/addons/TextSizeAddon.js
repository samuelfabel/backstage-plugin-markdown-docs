import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import IconButton from '@material-ui/core/IconButton';
import Tooltip from '@material-ui/core/Tooltip';
import FormatSizeIcon from '@material-ui/icons/FormatSize';
export function TextSizeAddon({ containerRef, }) {
    const [size, setSize] = useState(100);
    useEffect(() => {
        const container = containerRef?.current;
        if (container) {
            container.style.fontSize = `${size}%`;
        }
    }, [containerRef, size]);
    return (_jsx(Tooltip, { title: `Text size: ${size}%`, children: _jsx(IconButton, { "aria-label": `Text size: ${size}%`, onClick: () => setSize(s => (s >= 150 ? 100 : s + 10)), children: _jsx(FormatSizeIcon, {}) }) }));
}
export default TextSizeAddon;
