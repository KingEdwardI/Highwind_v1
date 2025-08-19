import { Box, Button, Flex } from "@radix-ui/themes";
import { ArrowDown } from "lucide-react";
import { MutableRefObject } from "react";

type ScrollToLatestFabProps = {
  visible: boolean;
  bottomRef: MutableRefObject<HTMLDivElement | null>;
};

export const ScrollToLatestFab = ({ visible, bottomRef }: ScrollToLatestFabProps) => (
  <Box
    style={{
      position: 'absolute',
      right: 'calc(var(--gutter-scrollbar) + 12px)',
      bottom: 12,
      transition: 'opacity 160ms ease',
      opacity: visible ? 0 : 0.9,
      pointerEvents: visible ? 'none' : 'auto',
      zIndex: 'var(--z-fab)'
    }}
  >
    <Button
      size="1"
      variant="soft"
      aria-label="Scroll to latest"
      onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })}
      style={{ borderRadius: 999, boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }}
    >
      <Flex align="center" gap="2">
        <ArrowDown size={14} />
        <span style={{ fontSize: 12 }}>Jump to latest</span>
      </Flex>
    </Button>
  </Box>
);


