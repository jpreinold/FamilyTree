import clsx from 'clsx';
import { useMemo } from 'react';
import RelationshipExplorer from '@/components/explorer/RelationshipExplorer';
import { useFamilyTreeSnapshot } from '@/state';

const InfoRow = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="flex justify-between text-sm text-slate-300">
    <span className="text-slate-400">{label}</span>
    <span className="font-medium text-slate-100">{value ?? '—'}</span>
  </div>
);

const PanelContent = () => {
  const snapshot = useFamilyTreeSnapshot();
  const focusPerson = useMemo(() => {
    if (!snapshot.focusPersonId) {
      return null;
    }
    return snapshot.people[snapshot.focusPersonId] ?? null;
  }, [snapshot.focusPersonId, snapshot.people]);

  return (
    <>
      <div className="border-b border-slate-800/60 px-6 py-5">
        <h2 className="text-base font-semibold text-slate-100">Relationship Details</h2>
        <p className="mt-1 text-sm text-slate-400">
          Inspect the selected person and understand how they connect to the focus individual.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {!focusPerson ? (
          <div className="rounded-lg border border-dashed border-slate-700/70 bg-slate-900/50 p-4 text-sm text-slate-400">
            Select or create a person to see their connections, relatives, and notes.
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <p className="text-lg font-semibold text-slate-100">{focusPerson.preferredName}</p>
              <p className="text-sm text-slate-400">Central person for relationship calculations.</p>
            </div>
            <div className="space-y-3 rounded-lg border border-slate-800/60 bg-slate-900/60 p-4">
              <InfoRow label="Birth" value={focusPerson.lifeEvents.birth ?? undefined} />
              <InfoRow label="Death" value={focusPerson.lifeEvents.death ?? undefined} />
              <InfoRow label="Gender" value={focusPerson.gender} />
            </div>
            {focusPerson.notes ? (
              <div className="space-y-2 rounded-lg border border-slate-800/60 bg-slate-900/60 p-4">
                <p className="text-sm font-medium text-slate-200">Notes</p>
                <p className="text-sm text-slate-300 leading-relaxed">{focusPerson.notes}</p>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-700/70 bg-slate-900/50 p-4 text-sm text-slate-400">
                Add notes, tags, and stories to enrich this profile.
              </div>
            )}
          </div>
        )}
        <RelationshipExplorer />
      </div>
    </>
  );
};

interface DetailsPanelProps {
  variant?: 'desktop' | 'mobile';
  className?: string;
}

export const DetailsPanel = ({ variant = 'desktop', className }: DetailsPanelProps) => {
  if (variant === 'mobile') {
    return (
      <div
        className={clsx(
          'flex h-full flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800/70 bg-slate-950/95 shadow-2xl shadow-slate-950/40 backdrop-blur',
          className
        )}
      >
        <PanelContent />
      </div>
    );
  }

  return (
    <aside
      className={clsx(
        'hidden w-full max-w-md flex-col border-l border-slate-800/60 bg-slate-950/80 backdrop-blur xl:flex',
        className
      )}
    >
      <PanelContent />
    </aside>
  );
};

export default DetailsPanel;

