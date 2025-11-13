import { useMemo } from 'react';
import { useFamilyTreeStore } from './store';

export const useFamilyTreeSnapshot = () => useFamilyTreeStore((state) => state.snapshot);

export const useFocusPersonId = () =>
  useFamilyTreeStore((state) => state.snapshot.focusPersonId);

export const useUndoRedo = () => {
  const canUndo = useFamilyTreeStore((state) => state.history.length > 0);
  const canRedo = useFamilyTreeStore((state) => state.future.length > 0);
  const undo = useFamilyTreeStore((state) => state.undo);
  const redo = useFamilyTreeStore((state) => state.redo);

  return useMemo(
    () => ({
      canUndo,
      canRedo,
      undo,
      redo,
    }),
    [canUndo, canRedo, undo, redo]
  );
};

