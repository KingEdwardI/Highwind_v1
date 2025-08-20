import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon } from '../../store/aeonsSlice';
import { ModelSelector } from '../headerComponents/ModelSelector';

export const AeonModelSelector = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  
  if (!aeon) return null;

  const handleModelChange = (modelName: string) => {
    dispatch(updateAeon({ id: aeonId, changes: { model: modelName } }));
  };

  return (
    <ModelSelector onSelectionChange={handleModelChange} />
  );
};
