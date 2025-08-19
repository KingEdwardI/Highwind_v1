// Sidebar resize handle logic and hooks

import { useState, useEffect } from "react";
import { useAppDispatch } from "../../store/hooks";
import { updateAppearance } from "../../store/settingsSlice";

interface UseResizeHandleProps {
  sidebarWidth: number;
}

export const useResizeHandle = ({ sidebarWidth }: UseResizeHandleProps) => {
  const dispatch = useAppDispatch();
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [startWidth, setStartWidth] = useState(sidebarWidth);

  // Mouse event handlers for resizing
  // Begin resize on mousedown of the resizer gutter
  const onResizeStart = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent text selection
    e.stopPropagation(); // Stop event bubbling
    
    setIsDragging(true);
    setStartX(e.clientX);
    setStartWidth(sidebarWidth);
    
    // Prevent text selection during drag
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    // Vendor-prefixed properties omitted for type safety; modern browsers honor userSelect.
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - startX;
    const newWidth = Math.max(200, Math.min(600, startWidth + deltaX)); // Min 200px, max 600px
    
    // Update CSS custom property immediately for responsive UI
    document.documentElement.style.setProperty('--size-sidebar', `${newWidth}px`);
  };

  const handleMouseUp = () => {
    if (!isDragging) return;
    
    setIsDragging(false);
    
    // Reset all cursor and selection styles
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    // Vendor-prefixed properties omitted.
    
    // Save the final width to Redux store
    const finalWidth = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--size-sidebar').replace('px', ''));
    // Persist sidebar width in appearance settings (field exists in schema)
    dispatch(updateAppearance({ sidebarWidth: finalWidth }));
  };

  // Set up global mouse events
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, startX, startWidth]);

  // Initialize sidebar width from settings
  useEffect(() => {
    document.documentElement.style.setProperty('--size-sidebar', `${sidebarWidth}px`);
  }, [sidebarWidth]);

  return { onResizeStart };
};
