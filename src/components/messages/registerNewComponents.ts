// Register the new bubble components
import { rendererRegistry } from "./RendererRegistry";
import { SystemBubble } from "./SystemBubble";
import { ToolBubble } from "./ToolBubble";
import { ChatBubble } from "./ChatBubble";
import {
  LegacyChatXRayRenderer,
  LegacyToolXRayRenderer,
  LegacySystemXRayRenderer,
} from "./LegacyAdapters";

export const registerNewComponents = () => {
  // New bubble components for normal and compact modes
  rendererRegistry.register('chat', 'normal', ChatBubble);
  rendererRegistry.register('chat', 'compact', ChatBubble);
  rendererRegistry.register('tool', 'normal', ToolBubble);
  rendererRegistry.register('tool', 'compact', ToolBubble);
  rendererRegistry.register('system', 'normal', SystemBubble);
  rendererRegistry.register('system', 'compact', SystemBubble);

  // Keep X-Ray mode renderers as legacy for now
  rendererRegistry.register('chat', 'xray', LegacyChatXRayRenderer);
  rendererRegistry.register('tool', 'xray', LegacyToolXRayRenderer);
  rendererRegistry.register('system', 'xray', LegacySystemXRayRenderer);

  console.log('New bubble message renderers registered');
};
