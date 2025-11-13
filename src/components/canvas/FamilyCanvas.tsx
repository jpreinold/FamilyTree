import { useMemo } from 'react';
import { useFamilyTreeSnapshot } from '@/state';

export const FamilyCanvas = () => {
  const snapshot = useFamilyTreeSnapshot();

  const focusName = useMemo(() => {
    if (!snapshot.focusPersonId) {
      return null;
    }
    return snapshot.people[snapshot.focusPersonId]?.preferredName ?? null;
  }, [snapshot.focusPersonId, snapshot.people]);

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.08),transparent_60%)]" />
      <div className="relative flex max-w-lg flex-col items-center gap-3 rounded-xl border border-dashed border-slate-700/70 bg-slate-900/70 p-10 text-center text-slate-300">
        <p className="text-lg font-semibold text-slate-100">Family graph canvas</p>
        <p className="text-sm text-slate-400">
          Pan, zoom, and explore your family network. Interactive nodes and relationship paths will
          render here.
        </p>
        <p className="rounded-full bg-brand-500/10 px-4 py-1 text-sm font-medium text-brand-200">
          Focus: {focusName ?? 'No person selected'}
        </p>
        <p className="text-xs text-slate-500">
          Upcoming features include branch collapsing, kinship highlights, and timeline overlays.
        </p>
      </div>
    </div>
  );
};

export default FamilyCanvas;

