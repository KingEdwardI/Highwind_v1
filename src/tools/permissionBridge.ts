type PermissionHandler = (toolName: string, description?: string) => Promise<boolean>;

let handler: PermissionHandler | null = null;

export const setPermissionHandler = (h: PermissionHandler) => {
  handler = h;
};

export const requestPermission = async (toolName: string, description?: string): Promise<boolean> => {
  if (!handler) return false;
  return handler(toolName, description);
};


