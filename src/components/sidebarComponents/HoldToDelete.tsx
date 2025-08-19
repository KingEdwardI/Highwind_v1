// Reusable hold-to-delete interaction component

import { Box, IconButton } from "@radix-ui/themes";
import { Trash2 } from "lucide-react";
import { useState, useRef } from "react";

interface HoldToDeleteProps {
  onDelete: () => void;
}

export const HoldToDelete = ({ onDelete }: HoldToDeleteProps) => {
  const holdMs = 2000;
  const [progress, setProgress] = useState(0);
  const frameRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const stop = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    startRef.current = null;
    triggeredRef.current = false;
    setProgress(0);
  };

  const tick = (now: number) => {
    if (startRef.current === null) startRef.current = now;
    const elapsed = now - startRef.current;
    const p = Math.min(1, elapsed / holdMs);
    setProgress(p);
    if (p >= 1 && !triggeredRef.current) {
      triggeredRef.current = true;
      onDelete();
      stop();
      return;
    }
    frameRef.current = requestAnimationFrame(tick);
  };

  const start = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(tick);
  };

  const handleStop = (e: React.MouseEvent) => {
    e.stopPropagation();
    stop();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(tick);
  };

  const handleTouchStop = (e: React.TouchEvent) => {
    e.stopPropagation();
    stop();
  };

  const radius = 7;
  const circumference = 2 * Math.PI * radius;

  return (
    <Box style={{ position: 'relative' }}>
      <IconButton
        size="1"
        variant="ghost"
        color="red"
        onMouseDown={start}
        onMouseUp={handleStop}
        onMouseLeave={handleStop}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchStop}
        style={{ width: 20, height: 20 }}
        title="Hold to delete"
      >
        <Trash2 size={12} />
      </IconButton>
      {progress > 0 && (
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          style={{ position: 'absolute', right: 0, top: 0, pointerEvents: 'none' }}
        >
          <circle
            cx="10"
            cy="10"
            r={radius}
            stroke="var(--red-9)"
            strokeWidth="2"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            style={{
              transformOrigin: '50% 50%',
              transform: 'rotate(-90deg)',
              transition: 'none'
            }}
          />
        </svg>
      )}
    </Box>
  );
};
