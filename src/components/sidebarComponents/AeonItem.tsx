import { Box, Text } from "@radix-ui/themes";

type AeonItemProps = {
  aeon: { id: string; name: string };
  isActive: boolean;
  onSelect: () => void;
};

const ROW_HEIGHT_PX = 36;

export const AeonItem = ({ aeon, isActive, onSelect }: AeonItemProps) => {
  return (
    <Box
      style={{
        height: ROW_HEIGHT_PX,
        padding: "0 8px",
        borderRadius: 4,
        backgroundColor: isActive ? "var(--gray-4)" : "var(--gray-3)",
        cursor: "pointer",
        transition: "background-color 120ms ease",
        display: "flex",
        alignItems: "center",
        boxSizing: "border-box",
        minWidth: 0,
        width: "100%",
        position: "relative"
      }}
      onClick={onSelect}
    >
      <Box style={{ minWidth: 0, flex: 1, paddingRight: 8 }}>
        <Text
          size="2"
          style={{
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "block"
          }}
        >
          {aeon.name}
        </Text>
      </Box>
    </Box>
  );
};


