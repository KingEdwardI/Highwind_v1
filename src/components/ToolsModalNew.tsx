// Wrapper for the new DevMenu component

import { DevMenuNew } from './devmenu/DevMenuNew';

export function ToolsModalNew({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DevMenuNew 
      isOpen={open} 
      onClose={() => onOpenChange(false)} 
    />
  );
}
