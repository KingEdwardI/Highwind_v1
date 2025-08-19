import { ReactNode, useMemo, useState } from "react";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";
import {
  Box,
  Button,
  Callout,
  Code,
  Flex,
  Heading,
  Separator,
  Text,
} from "@radix-ui/themes";

type GlobalErrorBoundaryProps = {
  children: ReactNode;
};

const formatErrorDetails = (error: unknown): string => {
  if (error instanceof Error) {
    return [
      `message: ${error.message}`,
      error.stack ? `stack:\n${error.stack}` : "(no stack)",
    ].join("\n\n");
  }
  try {
    return JSON.stringify(error, null, 2);
  } catch {
    return String(error);
  }
};

const Fallback = ({ error, resetErrorBoundary }: FallbackProps) => {
  const [copied, setCopied] = useState(false);
  const details = useMemo(() => formatErrorDetails(error), [error]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(details);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleClearLocal = () => {
    try {
      localStorage.clear();
    } catch {
      // ignore
    }
    // A soft retry first; if state is corrupt, user can reload
    resetErrorBoundary();
  };

  const handleReload = () => {
    window.location.reload();
  };

  return (
    <Box
      style={{
        height: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
      }}
    >
      <Box
        style={{
          width: "min(920px, 100%)",
          background: "var(--color-surface)",
          borderRadius: 12,
          boxShadow: "0 10px 30px rgba(0,0,0,0.35)",
          border: "1px solid var(--gray-a4)",
        }}
      >
        <Flex direction="column" gap="4" p="5">
          <Flex align="center" justify="between">
            <Heading size="6">Something went wrong</Heading>
            <Flex gap="2">
              <Button variant="soft" onClick={handleCopy}>
                {copied ? "Copied" : "Copy details"}
              </Button>
              <Button variant="soft" color="green" onClick={resetErrorBoundary}>
                Try again
              </Button>
              <Button variant="solid" color="green" onClick={handleReload}>
                Reload app
              </Button>
            </Flex>
          </Flex>

          <Text color="gray">
            The UI crashed. You can try again, clear local data, or reload. If this
            keeps happening, please share the error details.
          </Text>

          <Callout.Root color="red" variant="surface">
            <Callout.Text>
              <Text weight="bold">Runtime error</Text>
            </Callout.Text>
          </Callout.Root>

          <Separator size="4" my="2" />

          <Box
            style={{
              background: "var(--color-panel)",
              borderRadius: 8,
              border: "1px solid var(--gray-a4)",
              maxHeight: 360,
              overflow: "auto",
            }}
          >
            <Box p="3">
              <Code variant="ghost" style={{ whiteSpace: "pre-wrap" }}>
                {details}
              </Code>
            </Box>
          </Box>

          <Flex gap="2" mt="2">
            <Button variant="outline" color="gray" onClick={handleClearLocal}>
              Clear local data & retry
            </Button>
          </Flex>
        </Flex>
      </Box>
    </Box>
  );
};

export const GlobalErrorBoundary = ({ children }: GlobalErrorBoundaryProps) => {
  return (
    <ErrorBoundary FallbackComponent={Fallback} onReset={() => {}}>
      {children}
    </ErrorBoundary>
  );
};

export default GlobalErrorBoundary;


