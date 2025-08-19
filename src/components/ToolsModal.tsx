import DevModal from './devmenu/DevModal';

export function ToolsModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <DevModal 
      isOpen={open} 
      onClose={() => onOpenChange(false)} 
    />
  );
}
