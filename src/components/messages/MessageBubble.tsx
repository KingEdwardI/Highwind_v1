import { Box } from "@radix-ui/themes";
import type { CSSProperties, ReactNode } from "react";
import type { Message } from "../../store/chatSlice";

export type BubbleVariant = "user" | "assistant" | "tool" | "error" | "system";

export type MessageBubbleProps = {
  variant: BubbleVariant;
  status?: Message["status"];
  children: ReactNode;
};

const getBubbleStyles = (variant: BubbleVariant): CSSProperties => {
  const base: CSSProperties = {
    maxWidth: "85%",
    padding: "16px 20px 16px 24px", // top right bottom left - extra left padding for lists
    borderRadius: "12px",
    lineHeight: 1.5,
    fontSize: "14px",
  };

  switch (variant) {
    case "user":
      return {
        ...base,
        backgroundColor: "var(--accent-9)",
        color: "var(--accent-contrast)",
      };
    case "error":
      return {
        ...base,
        backgroundColor: "color-mix(in oklab, var(--red-4) 70%, transparent)",
        color: "var(--gray-12)",
        border: "1px solid var(--red-7)",
      };
    case "tool":
      return {
        ...base,
        backgroundColor: "var(--blue-4)",
        color: "var(--gray-12)",
        border: "1px solid var(--blue-7)",
      };
    case "system":
      return {
        ...base,
        backgroundColor: "var(--gray-3)",
        color: "var(--gray-12)",
        border: "1px solid var(--gray-6)",
      };
    case "assistant":
    default:
      return {
        ...base,
        backgroundColor: "var(--gray-4)",
        color: "var(--gray-12)",
      };
  }
};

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


