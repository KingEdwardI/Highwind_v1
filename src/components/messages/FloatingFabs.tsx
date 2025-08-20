import { Box, Button, Flex } from "@radix-ui/themes";
import { ArrowDown, Eye, EyeOff } from "lucide-react";
import { MutableRefObject } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { toggleXRayMode } from "../../store/uiSlice";

type FloatingFabsProps = {
  bottomRef: MutableRefObject<HTMLDivElement | null>;
  pinnedToBottom: boolean;
};

export const FloatingFabs = ({ bottomRef, pinnedToBottom }: FloatingFabsProps) => {
  const dispatch = useAppDispatch();
  const xrayEnabled = useAppSelector((s) => s.ui.xrayMode.enabled);

  const baseButtonStyle: React.CSSProperties = {
    borderRadius: 999,
    boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
    padding: 6,
    background: 'var(--gray-4)',
    color: 'var(--gray-12)',
    border: '1px solid var(--gray-6)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  };

  return (
    <Box
      style={{
        position: 'absolute',
        right: 'calc(var(--gutter-scrollbar) + 16px)',
        bottom: 'calc(var(--fab-bottom-offset, 72px) - 80px)',
        zIndex: 'var(--z-fab, 10)'
      }}
    >
      <Flex direction="column" gap="4">
        <Button
          aria-label="Toggle X-Ray"
          variant={xrayEnabled ? 'solid' : 'soft'}
          onClick={() => dispatch(toggleXRayMode())}
          style={{
            ...baseButtonStyle,
            opacity: 0.7,
            background: xrayEnabled ? 'var(--blue-4)' : 'var(--gray-4)',
            color: xrayEnabled ? 'white' : 'var(--gray-12)',
            border: xrayEnabled ? '1px solid var(--blue-10)' : '1px solid var(--gray-10)'
          }}
        >
          {xrayEnabled ? <EyeOff size={14} /> : <Eye size={14} />}
        </Button>

        <Button
          aria-label="Scroll to latest"
          variant="soft"
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })}
          style={{
            ...baseButtonStyle,
            opacity: pinnedToBottom ? 0.5 : 0.9
          }}
        >
          <ArrowDown size={14} />
        </Button>
      </Flex>
    </Box>
  );
};


