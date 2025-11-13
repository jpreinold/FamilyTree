import { useMemo } from 'react';
import type { PersonId } from '@/types';
import { computeKinshipMap } from './relations';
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

export const useKinshipMap = () => {
  const snapshot = useFamilyTreeStore((state) => state.snapshot);

  return useMemo(
    () => computeKinshipMap(snapshot, snapshot.focusPersonId),
    [snapshot]
  );
};

export const useKinshipInfo = (personId: PersonId | null | undefined) => {
  const kinshipMap = useKinshipMap();

  if (!personId) {
    return undefined;
  }

  return kinshipMap[personId];
};

