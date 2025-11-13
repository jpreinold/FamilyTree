import { useEffect, useMemo, useState } from 'react';
import type { PersonId } from '@/types';
import { useFamilyTreeStore } from '@/state';
import { getKinshipBetween } from '@/state/relations';

interface RelationshipExplorerProps {
  onHighlight?: (id: PersonId | null) => void;
}

const MAX_HISTORY = 6;

const formatNarrative = (
  snapshotPeople: Record<PersonId, { preferredName: string }>,
  fromId: PersonId,
  toId: PersonId,
  relationLabel: string,
  isBlood: boolean,
  qualifiers: string[],
  distance: number
) => {
  const fromName = snapshotPeople[fromId]?.preferredName ?? 'Unknown';
  const toName = snapshotPeople[toId]?.preferredName ?? 'Unknown';
  const base = relationLabel.toLowerCase();
  const connection = isBlood ? 'blood relative' : 'non-blood connection';
  const qualifierText = qualifiers.length ? ` (${qualifiers.join(', ')})` : '';
  const depth =
    distance === 0 ? '' : distance === 1 ? 'They are directly connected.' : `They are ${distance} steps apart.`;

  return `${toName} is ${fromName}'s ${base}${qualifierText}. This is a ${connection}. ${depth}`.trim();
};

const relationshipQualifiers = (flags: {
  inLaw: boolean;
  adoptive: boolean;
  step: boolean;
  guardian: boolean;
}) => {
  const result: string[] = [];
  if (flags.guardian) result.push('guardian');
  if (flags.inLaw) result.push('in-law');
  if (flags.step) result.push('step');
  if (flags.adoptive) result.push('adoptive');
  return result;
};

const buildPath = (
  fromId: PersonId,
  relation:
    | ReturnType<typeof getKinshipBetween>
    | undefined,
  people: Record<PersonId, { preferredName: string }>
) => {
  if (!relation || relation.path.length === 0) {
    return [];
  }
  const sequence: PersonId[] = [fromId];
  relation.path.forEach((step) => {
    sequence.push(step.to);
  });
  return sequence.map((id, index) => ({
    id,
    label: people[id]?.preferredName ?? `Person ${index + 1}`,
    step: relation.path[index - 1]?.type,
  }));
};

export const RelationshipExplorer = ({ onHighlight }: RelationshipExplorerProps) => {
  const snapshot = useFamilyTreeStore((state) => state.snapshot);
  const setFocus = useFamilyTreeStore((state) => state.setFocusPerson);

  const people = snapshot.people;
  const focusId = snapshot.focusPersonId ?? null;

  const [fromId, setFromId] = useState<PersonId | ''>(focusId ?? '');
  const [toId, setToId] = useState<PersonId | ''>('');
  const [history, setHistory] = useState<PersonId[]>([]);

  useEffect(() => {
    if (focusId) {
      setFromId((prev) => (prev ? prev : focusId));
      setHistory((prev) => {
        const next = [focusId, ...prev.filter((id) => id !== focusId)];
        return next.slice(0, MAX_HISTORY);
      });
    }
  }, [focusId]);

  useEffect(() => {
    if (!onHighlight) {
      return;
    }
    if (toId) {
      onHighlight(toId as PersonId);
      return;
    }
    if (fromId) {
      onHighlight(fromId as PersonId);
      return;
    }
    onHighlight(null);
  }, [fromId, onHighlight, toId]);

  const sortedPeople = useMemo(
    () => Object.values(people).sort((a, b) => a.preferredName.localeCompare(b.preferredName)),
    [people]
  );

  const relation = useMemo(() => {
    if (!fromId || !toId) {
      return undefined;
    }
    return getKinshipBetween(snapshot, fromId, toId);
  }, [fromId, snapshot, toId]);

  const narrative = useMemo(() => {
    if (!fromId || !toId) {
      return 'Choose two people to generate a kinship summary.';
    }
    if (!relation || relation.baseRelation === 'Unrelated' || relation.distance === Number.POSITIVE_INFINITY) {
      const fromName = people[fromId]?.preferredName ?? 'Unknown';
      const toName = people[toId]?.preferredName ?? 'Unknown';
      return `No recorded kinship path links ${fromName} and ${toName} yet.`;
    }

    const qualifiers = relationshipQualifiers(relation.flags);
    return formatNarrative(
      people,
      fromId,
      toId,
      relation.formattedRelation,
      relation.isBloodRelative,
      qualifiers,
      relation.distance
    );
  }, [fromId, toId, people, relation]);

  const relationPath = useMemo(() => {
    if (!fromId || !relation) {
      return [];
    }
    return buildPath(fromId, relation, people);
  }, [fromId, people, relation]);

  const quickFocusChange = (id: PersonId | '') => {
    if (!id) {
      setFocus(null);
      return;
    }
    setFocus(id);
  };

  const swapSelection = () => {
    setFromId(toId);
    setToId(fromId);
  };

  const fromPerson = fromId ? people[fromId] : undefined;
  const toPerson = toId ? people[toId] : undefined;

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-slate-800/70 bg-slate-950/80 p-4 text-xs text-slate-300 shadow-xl shadow-slate-950/50 backdrop-blur">
      <header className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-slate-100">Relationship explorer</h3>
        <p className="text-[11px] leading-relaxed text-slate-400">
          How are two people connected? Pick anyone to map the kinship path and send either person into focus.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-2">
        <select
          value={fromId}
          onChange={(event) => setFromId(event.target.value as PersonId | '')}
          className="w-full rounded-md border border-slate-800/70 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/30"
        >
          <option value="">Starting person</option>
          {sortedPeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
        <select
          value={toId}
          onChange={(event) => setToId(event.target.value as PersonId | '')}
          className="w-full rounded-md border border-slate-800/70 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/30"
        >
          <option value="">Target person</option>
          {sortedPeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={swapSelection}
            className="flex flex-1 items-center justify-center rounded-md border border-slate-800/70 bg-slate-900/80 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:border-brand-400/60 hover:text-brand-200"
            disabled={!fromId && !toId}
          >
            Swap
          </button>
          <button
            type="button"
            onClick={() => {
              setFromId(focusId ?? '');
              setToId('');
            }}
            className="flex flex-1 items-center justify-center rounded-md border border-slate-800/70 bg-slate-900/80 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:border-brand-400/60 hover:text-brand-200"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-800/60 bg-slate-900/70 p-3">
        <p className="text-sm font-medium text-slate-100">Kinship narrative</p>
        <p className="text-[11px] leading-relaxed text-slate-300">{narrative}</p>
        {relation && relation.baseRelation !== 'Unrelated' && (
          <div className="flex flex-wrap gap-1 text-[10px] text-slate-400">
            <span className="rounded-full bg-slate-800/70 px-2 py-0.5">
              Relation: {relation.formattedRelation}
            </span>
            <span className="rounded-full bg-slate-800/70 px-2 py-0.5">
              Distance: {relation.distance}
            </span>
            <span className="rounded-full bg-slate-800/70 px-2 py-0.5">
              {relation.isBloodRelative ? 'Blood relative' : 'Extended connection'}
            </span>
          </div>
        )}
      </div>

      {relationPath.length > 0 && (
        <div className="space-y-2 rounded-lg border border-slate-800/60 bg-slate-900/70 p-3">
          <p className="text-sm font-medium text-slate-100">Relationship path</p>
          <ol className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
            {relationPath.map((node, index) => (
              <li key={node.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setToId(node.id);
                    onHighlight?.(node.id);
                  }}
                  className="rounded-full border border-slate-800/60 bg-slate-900/80 px-3 py-1 text-[11px] font-medium text-slate-200 transition hover:border-brand-400/60 hover:text-brand-200"
                >
                  {node.label}
                </button>
                {index < relationPath.length - 1 && (
                  <span className="text-slate-600">
                    →{' '}
                    <span className="text-[10px] uppercase tracking-wide text-slate-500">
                      {relation?.path[index]?.type ?? ''}
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="space-y-2 rounded-lg border border-slate-800/60 bg-slate-900/70 p-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-100">Focus tools</p>
          <span className="text-[10px] text-slate-500">Quick jump</span>
        </div>
        <select
          value={focusId ?? ''}
          onChange={(event) => quickFocusChange(event.target.value as PersonId | '')}
          className="w-full rounded-md border border-slate-800/70 bg-slate-900/80 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/30"
        >
          <option value="">Select focus person</option>
          {sortedPeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
        {history.length > 0 && (
          <div className="flex flex-wrap gap-2 text-[10px] text-slate-400">
            {history.map((id) => {
              const person = people[id];
              if (!person) {
                return null;
              }
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => quickFocusChange(id)}
                  className="rounded-full border border-slate-800/70 bg-slate-900/70 px-3 py-1 font-medium text-slate-200 transition hover:border-brand-400/60 hover:text-brand-200"
                >
                  {person.preferredName}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <footer className="space-y-1 text-[10px] text-slate-500">
        <p>
          Double-clicking a node or using the focus controls will recenter the canvas and sync this explorer.
        </p>
        <p>
          Need deeper analysis? Increase the canvas depth limit to reveal more relatives for mapping.
        </p>
      </footer>

      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-200">
        <button
          type="button"
          onClick={() => fromId && setFocus(fromId as PersonId)}
          className="rounded-md border border-slate-800/70 bg-slate-900/80 px-2 py-2 font-medium transition hover:border-brand-400/60 hover:text-brand-200 disabled:cursor-not-allowed disabled:text-slate-600"
          disabled={!fromId}
        >
          Focus {fromPerson?.preferredName ?? 'start'}
        </button>
        <button
          type="button"
          onClick={() => toId && setFocus(toId as PersonId)}
          className="rounded-md border border-slate-800/70 bg-slate-900/80 px-2 py-2 font-medium transition hover:border-brand-400/60 hover:text-brand-200 disabled:cursor-not-allowed disabled:text-slate-600"
          disabled={!toId}
        >
          Focus {toPerson?.preferredName ?? 'target'}
        </button>
      </div>
    </section>
  );
};

export default RelationshipExplorer;

