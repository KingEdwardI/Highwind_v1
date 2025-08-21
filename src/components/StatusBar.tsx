import { Flex, Text } from "@radix-ui/themes";
import { Hash, Zap, Clock, Database, MessageCircle, Shield } from "lucide-react";
import { useAppSelector } from "../store/hooks";
import { useEffect, useMemo, useState } from "react";

interface StatusMetricProps {
  icon: React.ReactNode;
  value: string;
  label: string;
}

const StatusMetric = ({ icon, value, label }: StatusMetricProps) => (
  <Flex align="center" gap="1" style={{ fontSize: "11px", color: "var(--gray-11)" }}>
    {icon}
    <Text size="1" weight="medium">{value}</Text>
    <Text size="1">{label}</Text>
  </Flex>
);

const StatusBar = () => {
  const { totalTokens, messages } = useAppSelector((state) => state.chat);

  // Probe for MCP status by checking the global created in bridge logs
  const [mcpReady, setMcpReady] = useState<boolean>(false);
  useEffect(() => {
    // naive signal: the bridge logs on init; we can set a flag on window when server constructed
    // safer: rely on the global setter in mcpBridge, but here we just check a well-known flag
    setMcpReady(Boolean((window as any).__MCP_READY__));
    const id = setInterval(() => setMcpReady(Boolean((window as any).__MCP_READY__)), 1500);
    return () => clearInterval(id);
  }, []);

  // Calculate throughput from recent assistant messages
  const throughput = useMemo(() => {
    const recentMessages = messages
      .filter(msg => !msg.isUser && (msg as any).tokens && (msg as any).responseTime)
      .slice(-5);
    if (recentMessages.length === 0) return 0;
    const totalTok = recentMessages.reduce((sum, msg) => sum + ((msg as any).tokens || 0), 0);
    const totalTime = recentMessages.reduce((sum, msg) => sum + ((msg as any).responseTime || 0), 0);
    return totalTime > 0 ? Math.round((totalTok / (totalTime / 1000))) : 0;
  }, [messages]);

  // Calculate average latency from recent messages
  const avgLatency = useMemo(() => {
    const recentMessages = messages
      .filter(msg => !msg.isUser && (msg as any).responseTime)
      .slice(-5);
    if (recentMessages.length === 0) return 0;
    const totalLatency = recentMessages.reduce((sum, msg) => sum + ((msg as any).responseTime || 0), 0);
    return Math.round(totalLatency / recentMessages.length);
  }, [messages]);

  // Total requests count (user messages)
  const totalRequests = messages.filter(msg => msg.isUser).length;

  // Mock database connection status
  const dbStatus = "connected"; // placeholder

  return (
    <Flex
      align="center"
      justify="end"
      style={{
        height: "var(--size-statusbar)",
        padding: "0 var(--space-page-x)",
        borderTop: "1px solid var(--gray-6)",
        backgroundColor: "var(--gray-2)",
      }}
    >
      {/* Status metrics */}
      <Flex align="center" gap="4">
        <StatusMetric
          icon={<Shield size={12} />}
          value={mcpReady ? "MCP" : "MCP"}
          label={mcpReady ? "ready" : "init"}
        />
        <StatusMetric
          icon={<Database size={12} />}
          value={dbStatus}
          label=""
        />
        <StatusMetric
          icon={<MessageCircle size={12} />}
          value={totalRequests.toString()}
          label="requests"
        />
        <StatusMetric
          icon={<Clock size={12} />}
          value={`${avgLatency}ms`}
          label="latency"
        />
        <StatusMetric
          icon={<Zap size={12} />}
          value={throughput.toString()}
          label="tok/s"
        />
        <StatusMetric
          icon={<Hash size={12} />}
          value={totalTokens.toString()}
          label="tokens"
        />
      </Flex>
    </Flex>
  );
};

export { StatusBar };
