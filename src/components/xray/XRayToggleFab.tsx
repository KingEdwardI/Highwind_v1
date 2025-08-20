import { Box, Button, Flex, Text } from "@radix-ui/themes";
import { Eye, EyeOff } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { toggleXRayMode } from "../../store/uiSlice";
import { useEffect } from "react";

export const XRayToggleFab = () => {
  const dispatch = useAppDispatch();
  const xrayEnabled = useAppSelector(state => state.ui.xrayMode.enabled);
  
  // Keyboard shortcut: Ctrl+Shift+X
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'X' || e.key === 'x')) {
        e.preventDefault();
        dispatch(toggleXRayMode());
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch]);
  
  return (
    <Box
      style={{
        position: 'absolute',
        right: 'calc(var(--gutter-scrollbar) + 12px)', // Same alignment as jump button
        bottom: 'calc(var(--fab-bottom-offset, 72px) - 32px)', // 100px lower than before (48px above jump)
        zIndex: 'var(--z-fab, 10)',
        transition: 'all 160ms ease',
      }}
    >
      <Button
        size="1"
        variant={xrayEnabled ? "solid" : "soft"}
        onClick={() => dispatch(toggleXRayMode())}
        style={{
          borderRadius: 999,
          boxShadow: xrayEnabled 
            ? '0 0 16px var(--blue-7), 0 6px 18px rgba(0,0,0,0.35)' 
            : '0 4px 12px rgba(0,0,0,0.25)',
          background: xrayEnabled ? 'var(--blue-9)' : 'var(--gray-4)',
          color: xrayEnabled ? 'white' : 'var(--gray-12)',
          border: xrayEnabled ? '1px solid var(--blue-10)' : '1px solid var(--gray-6)',
          padding: '8px',
          opacity: xrayEnabled ? 1 : 0.7,
        }}
        aria-label="Toggle X-Ray"
      >
        {xrayEnabled ? <EyeOff size={16} /> : <Eye size={16} />}
      </Button>
    </Box>
  );
};
