import { ComponentType } from 'react';
import type { Message } from '../../store/chatSlice';
import type { ViewMode } from './ViewContext';

export interface MessageRendererProps {
  message: Message;
}

export type MessageRenderer = ComponentType<MessageRendererProps>;

type RegistryKey = `${Message['kind'] | 'chat'}:${ViewMode}`;

class ComponentRegistry {
  private registry = new Map<RegistryKey, MessageRenderer>();

  register(messageKind: Message['kind'] | 'chat', viewMode: ViewMode, component: MessageRenderer) {
    const key: RegistryKey = `${messageKind}:${viewMode}`;
    this.registry.set(key, component);
  }

  get(messageKind: Message['kind'] | 'chat', viewMode: ViewMode): MessageRenderer | null {
    const key: RegistryKey = `${messageKind}:${viewMode}`;
    return this.registry.get(key) || null;
  }

  // Fallback logic: if exact match not found, try normal mode, then default
  resolve(messageKind: Message['kind'] | 'chat', viewMode: ViewMode): MessageRenderer | null {
    // Try exact match first
    let component = this.get(messageKind, viewMode);
    if (component) return component;

    // Fallback to normal mode if not found
    if (viewMode !== 'normal') {
      component = this.get(messageKind, 'normal');
      if (component) return component;
    }

    // Final fallback to chat:normal for unknown message kinds
    if (messageKind !== 'chat') {
      component = this.get('chat', 'normal');
      if (component) return component;
    }

    return null;
  }
}

export const rendererRegistry = new ComponentRegistry();

// Helper to get message kind with fallback
export const getMessageKind = (message: Message): Message['kind'] | 'chat' => {
  return message.kind || 'chat';
};
