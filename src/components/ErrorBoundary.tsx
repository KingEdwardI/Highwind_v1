import React from "react";
import { Box, Button, Card, Code, Flex, Heading, Text } from "@radix-ui/themes";
import { Copy, RotateCw, RefreshCw, Trash2 } from "lucide-react";

type ErrorBoundaryState = { hasError: boolean; error?: unknown };

const formatErrorDetails = (error: unknown): { message: string; stack: string } => {
  if (error instanceof Error) {
    return {
      message: error.message || "Unknown error",
      stack: error.stack || "(no stack)"
    };
  }
  try {
    return { message: String(error), stack: JSON.stringify(error, null, 2) };
  } catch {
    return { message: String(error), stack: "(no stack)" };
  }
};

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  constructor(props: React.PropsWithChildren) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, errorInfo: unknown) {
    // Minimal logging so parameters are used; replace with real telemetry if desired.
    // eslint-disable-next-line no-console
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  private handleCopyDetails = async () => {
    const { message, stack } = formatErrorDetails(this.state.error);
    const text = `message: ${message}\n\nstack:\n${stack}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
  };

  private handleClearLocalAndRetry = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {
      // ignore
    }
    this.handleRetry();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    const { message, stack } = formatErrorDetails(this.state.error);

    return (
      <Box style={{ minHeight: "100vh" }}>
        <Flex align="center" justify="center" style={{ minHeight: "100vh", padding: 24 }}>
          <Card size="4" style={{ width: "min(860px, 100vw)" }}>
            <Box p="5" style={{ padding: "16px" , backgroundColor: "#1F1F1F"}}>
              <Flex direction="column" gap="5">
                <Text style={{ fontSize: "1.25rem", fontWeight: 600, paddingLeft:"16px", borderBottom: "1px solid var(--gray-a4)", paddingBottom: 8 }}>Something went wrong</Text>

                <Text color="red" weight="bold" style={{ padding: "16px", paddingLeft:"16px" }}>{message}</Text>
                <Text highContrast style={{ padding: "16px" }}>
                  The UI crashed. You can try again, clear local data, or reload.
                </Text>

                <Box style={{ maxHeight: 360, overflow: "auto", border: "1px solid var(--gray-a4)", borderRadius: 8, background: "var(--gray-2)", padding: "16px", margin: "16px" }}>
                  <Box p="4">
                    <Code variant="ghost" style={{ display: "block", whiteSpace: "pre", lineHeight: 1.6 }}>
                      {`stack:\n${stack}`}
                    </Code>
                  </Box>
                </Box>

                <Flex align="center" justify="end" gap="3" wrap="wrap" style={{ paddingTop: 4 }}>
                  <Button size="2" highContrast onClick={this.handleCopyDetails} style={{ margin: "16px", padding: "8px", backgroundColor: "#799D6A", borderRadius: "4px" }}>
                    <Copy size={14} style={{ marginRight: 8 }} />
                    Copy details
                  </Button>
                  <Button size="2" highContrast onClick={this.handleClearLocalAndRetry}style={{ margin: "16px", padding: "8px", backgroundColor: "#799D6A", borderRadius: "4px" }}>
                    <Trash2 size={14} style={{ marginRight: 8 }} />
                    Clear local data & retry
                  </Button>
                  <Button size="2" highContrast onClick={this.handleRetry}style={{ margin: "16px", padding: "8px", backgroundColor: "#799D6A", borderRadius: "4px" }}>
                    <RotateCw size={14} style={{ marginRight: 8 }} />
                    Try again
                  </Button>
                  <Button size="2" variant="solid" color="gray" highContrast onClick={() => window.location.reload()}style={{ margin: "16px", padding: "8px", backgroundColor: "#799D6A", borderRadius: "4px" }}>
                    <RefreshCw size={14} style={{ marginRight: 8 }} />
                    Reload
                  </Button>
                </Flex>
              </Flex>
            </Box>
          </Card>
        </Flex>
      </Box>
    );
  }
}

export default ErrorBoundary;


