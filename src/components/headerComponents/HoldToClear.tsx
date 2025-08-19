// Reusable hold-to-clear interaction component

import { Button } from "@radix-ui/themes";
import { Trash2 } from "lucide-react";
import { useState, useRef } from "react";
import { useAppDispatch } from "../../store/hooks";
import { clearMessages } from "../../store/chatSlice";

export const HoldToClear = () => {
  const dispatch = useAppDispatch();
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
      dispatch(clearMessages());
      stop();
      return;
    }
    frameRef.current = requestAnimationFrame(tick);
  };

  const start = () => {
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(tick);
  };

  const radius = 9;
  const circumference = 2 * Math.PI * radius;

  return (
    <Button
      onMouseDown={start}
      onMouseUp={stop}
      onMouseLeave={stop}
      onTouchStart={start}
      onTouchEnd={stop}
      variant="outline"
      size="2"
      style={{
        position: 'relative',
        overflow: 'hidden'
      }}
      title="Hold to clear messages"
    >
      <Trash2 size={14} />
      {progress > 0 && (
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 40 40"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            pointerEvents: 'none',
            zIndex: 1
          }}
        >
          <circle
            cx="20"
            cy="20"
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
    </Button>
  );
};
