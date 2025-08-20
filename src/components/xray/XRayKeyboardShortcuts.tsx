import { useEffect } from "react";
import { useAppDispatch } from "../../store/hooks";
import { 
  toggleXRayMode, 
  toggleSystemPrompt, 
  toggleStreamingChunks, 
  toggleStateInspector 
} from "../../store/uiSlice";

export const XRayKeyboardShortcuts = () => {
  const dispatch = useAppDispatch();
  
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if Ctrl+Shift is pressed
      if (!e.ctrlKey || !e.shiftKey) return;
      
      switch(e.key.toLowerCase()) {
        case 'x':
          // Toggle X-Ray mode
          e.preventDefault();
          dispatch(toggleXRayMode());
          break;
          
        case 's':
          // Toggle state inspector
          e.preventDefault();
          dispatch(toggleStateInspector());
          break;
          
        case 'p':
          // Toggle system prompt visibility
          e.preventDefault();
          dispatch(toggleSystemPrompt());
          break;
          
        case 'c':
          // Toggle streaming chunks
          e.preventDefault();
          dispatch(toggleStreamingChunks());
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatch]);
  
  return null;
};
