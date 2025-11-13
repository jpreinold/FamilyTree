import { useMemo } from 'react';
import PersonCard from './PersonCard';
import { useFamilyTreeStore } from '@/state';
import type { PersonId } from '@/types';

export const PeopleList = () => {
  const people = useFamilyTreeStore((state) => state.snapshot.people);
  const relationships = useFamilyTreeStore((state) => state.snapshot.relationships);
  const focusPersonId = useFamilyTreeStore((state) => state.snapshot.focusPersonId);
  const setFocus = useFamilyTreeStore((state) => state.setFocusPerson);
  const removePerson = useFamilyTreeStore((state) => state.removePerson);

  const sortedPeople = useMemo(() => {
    return Object.values(people).sort((a, b) => a.preferredName.localeCompare(b.preferredName));
  }, [people]);

  const disableRemove = sortedPeople.length <= 1;

  const handleRemove = (id: PersonId) => {
    if (disableRemove) {
      return;
    }

    const confirmed =
      typeof window === 'undefined'
        ? true
        : window.confirm('Remove this person and their linked relationships?');

    if (!confirmed) {
      return;
    }

    removePerson(id);
  };

  if (!sortedPeople.length) {
    return (
      <div className="rounded-lg border border-dashed border-slate-700/70 bg-slate-900/60 p-4 text-sm text-slate-400">
        Add your first family member to start building the tree.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {sortedPeople.map((person) => (
        <PersonCard
          key={person.id}
          person={person}
          focusPersonId={focusPersonId}
          relationships={relationships}
          onFocus={setFocus}
          onRemove={handleRemove}
          disableRemove={disableRemove && person.id === focusPersonId}
        />
      ))}
    </div>
  );
};

export default PeopleList;

