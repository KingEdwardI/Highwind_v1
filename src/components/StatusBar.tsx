import { Flex, Button, Text } from "@radix-ui/themes";
import { Settings, Hash, Zap, Clock, Database, MessageCircle } from "lucide-react";
import { useAppSelector } from "../store/hooks";
import { SettingsModal } from "./SettingsModal";
import { useMemo, useState } from "react";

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
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleSettingsClick = () => {
    setSettingsOpen(true);
  };

  // Calculate throughput from recent assistant messages
  const throughput = useMemo(() => {
    const recentMessages = messages
      .filter(msg => !msg.isUser && msg.tokens && msg.responseTime)
      .slice(-5); // Last 5 assistant messages
    
    if (recentMessages.length === 0) return 0;
    
    const totalTokens = recentMessages.reduce((sum, msg) => sum + (msg.tokens || 0), 0);
    const totalTime = recentMessages.reduce((sum, msg) => sum + (msg.responseTime || 0), 0);
    
    return totalTime > 0 ? Math.round((totalTokens / (totalTime / 1000))) : 0;
  }, [messages]);

  // Calculate average latency from recent messages
  const avgLatency = useMemo(() => {
    const recentMessages = messages
      .filter(msg => !msg.isUser && msg.responseTime)
      .slice(-5); // Last 5 assistant messages
    
    if (recentMessages.length === 0) return 0;
    
    const totalLatency = recentMessages.reduce((sum, msg) => sum + (msg.responseTime || 0), 0);
    return Math.round(totalLatency / recentMessages.length);
  }, [messages]);

  // Total requests count (user messages)
  const totalRequests = messages.filter(msg => msg.isUser).length;

  // Mock database connection status
  const dbStatus = "connected"; // This would come from actual DB state in real implementation

  return (
    <>
      <Flex
        align="center"
        justify="between"
        style={{
          height: "var(--size-statusbar)",
          padding: "0 var(--space-page-x)",
          borderTop: "1px solid var(--gray-6)",
          backgroundColor: "var(--gray-2)",
        }}
      >
        {/* Left side - Settings */}
        <Button
          variant="ghost"
          size="1"
          onClick={handleSettingsClick}
          style={{ padding: "4px" }}
        >
          <Settings size={16} />
        </Button>
        
        {/* Right side - Status metrics */}
        <Flex align="center" gap="4">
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
      
      <SettingsModal 
        isOpen={settingsOpen} 
        onClose={() => setSettingsOpen(false)} 
      />
    </>
  );
};

export { StatusBar };
