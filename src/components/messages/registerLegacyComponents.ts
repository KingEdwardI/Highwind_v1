// Register all legacy components with the new registry system
import { rendererRegistry } from "./RendererRegistry";
import {
  LegacyChatRenderer,
  LegacyToolRenderer,
  LegacySystemRenderer,
  LegacyChatXRayRenderer,
  LegacyToolXRayRenderer,
  LegacySystemXRayRenderer,
} from "./LegacyAdapters";

export const registerLegacyComponents = () => {
  // Normal and compact modes use the same renderers for now
  rendererRegistry.register('chat', 'normal', LegacyChatRenderer);
  rendererRegistry.register('chat', 'compact', LegacyChatRenderer);
  rendererRegistry.register('tool', 'normal', LegacyToolRenderer);
  rendererRegistry.register('tool', 'compact', LegacyToolRenderer);
  rendererRegistry.register('system', 'normal', LegacySystemRenderer);
  rendererRegistry.register('system', 'compact', LegacySystemRenderer);

  // X-Ray mode renderers
  rendererRegistry.register('chat', 'xray', LegacyChatXRayRenderer);
  rendererRegistry.register('tool', 'xray', LegacyToolXRayRenderer);
  rendererRegistry.register('system', 'xray', LegacySystemXRayRenderer);

  console.log('Legacy message renderers registered');
};
