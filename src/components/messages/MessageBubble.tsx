import { Box } from "@radix-ui/themes";
import type { CSSProperties, ReactNode } from "react";
import { createBubbleStyles } from "../../lib/theme-utils";
import type { Message } from "../../store/chatSlice";

export type BubbleVariant = "user" | "assistant" | "tool" | "error" | "system";

export type MessageBubbleProps = {
  variant: BubbleVariant;
  status?: Message["status"];
  children: ReactNode;
};

const getBubbleStyles = (variant: BubbleVariant): CSSProperties => createBubbleStyles(variant);

export const getVariantFromMessage = (msg: Message): BubbleVariant => {
  if (msg.isUser) return "user";
  if (msg.status === "failed") return "error";
  if (msg.kind === "system") return "system";
  if (msg.kind === "tool" || (msg.model?.startsWith("tool:") ?? false)) return "tool";
  return "assistant";
};

export const MessageBubble = ({ variant, children }: MessageBubbleProps) => {
  const style = getBubbleStyles(variant);

  return (
    <Box style={style}>
      {children}
    </Box>
  );
};


