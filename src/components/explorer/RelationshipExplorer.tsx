import { useMemo, useState } from 'react';
import { useFamilyTreeStore } from '@/state';
import type { PersonId } from '@/types';

export const RelationshipExplorer = () => {
  const people = useFamilyTreeStore((state) => state.snapshot.people);
  const [fromId, setFromId] = useState<PersonId | ''>('');
  const [toId, setToId] = useState<PersonId | ''>('');

  const sortedPeople = useMemo(() => {
    return Object.values(people).sort((a, b) => a.preferredName.localeCompare(b.preferredName));
  }, [people]);

  const fromPerson = fromId ? people[fromId] : undefined;
  const toPerson = toId ? people[toId] : undefined;

  return (
    <section className="space-y-3 rounded-lg border border-slate-800/60 bg-slate-900/60 p-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-100">Relationship explorer</h3>
        <p className="text-xs text-slate-400">
          Pick any two people to calculate how they are related. Intelligent kinship paths will be
          powered here soon.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2">
        <select
          value={fromId}
          onChange={(event) => setFromId(event.target.value as PersonId | '')}
          className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
        >
          <option value="">Select starting person</option>
          {sortedPeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
        <select
          value={toId}
          onChange={(event) => setToId(event.target.value as PersonId | '')}
          className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
        >
          <option value="">Select target person</option>
          {sortedPeople.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
      </div>
      <div className="rounded-md border border-dashed border-slate-700/70 bg-slate-900/70 p-3 text-sm text-slate-300">
        {fromPerson && toPerson ? (
          <p>
            Relationship insight between{' '}
            <span className="font-semibold text-slate-100">{fromPerson.preferredName}</span> and{' '}
            <span className="font-semibold text-slate-100">{toPerson.preferredName}</span> is coming
            soon. We will reveal kinship titles, bloodline depth, and shared ancestors here.
          </p>
        ) : (
          <p>Select two family members to preview their future kinship analysis.</p>
        )}
      </div>
    </section>
  );
};

export default RelationshipExplorer;

