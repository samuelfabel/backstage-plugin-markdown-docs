import React, { useEffect, useState } from 'react';
import IconButton from '@material-ui/core/IconButton';
import Tooltip from '@material-ui/core/Tooltip';
import FormatSizeIcon from '@material-ui/icons/FormatSize';

export function TextSizeAddon({
  containerRef,
}: {
  containerRef?: React.RefObject<HTMLElement>;
}) {
  const [size, setSize] = useState(100);

  useEffect(() => {
    const container = containerRef?.current;
    if (container) {
      container.style.fontSize = `${size}%`;
    }
  }, [containerRef, size]);

  return (
    <Tooltip title={`Text size: ${size}%`}>
      <IconButton
        aria-label={`Text size: ${size}%`}
        onClick={() => setSize(s => (s >= 150 ? 100 : s + 10))}
      >
        <FormatSizeIcon />
      </IconButton>
    </Tooltip>
  );
}

export default TextSizeAddon;
