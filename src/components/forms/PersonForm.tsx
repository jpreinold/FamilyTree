import { useMemo, useState } from 'react';
import { useFamilyTreeStore } from '@/state';
import type { FormEvent } from 'react';
import type { PersonId, RelationshipKind, RelationshipNature } from '@/types';

const relationshipKinds: RelationshipKind[] = ['parent', 'child', 'spouse', 'partner', 'sibling'];
const relationshipNatures: RelationshipNature[] = [
  'biological',
  'adoptive',
  'step',
  'in-law',
  'guardian',
];

interface FormState {
  name: string;
  relatedToId: PersonId | '';
  relationshipKind: RelationshipKind;
  relationshipNature: RelationshipNature;
  notes: string;
}

const initialState: FormState = {
  name: '',
  relatedToId: '',
  relationshipKind: 'parent',
  relationshipNature: 'biological',
  notes: '',
};

export const PersonForm = () => {
  const [formState, setFormState] = useState<FormState>(initialState);
  const { name, relatedToId, relationshipKind, relationshipNature, notes } = formState;

  const snapshot = useFamilyTreeStore((state) => state.snapshot);
  const addPerson = useFamilyTreeStore((state) => state.addPerson);
  const linkRelationship = useFamilyTreeStore((state) => state.linkRelationship);
  const setFocus = useFamilyTreeStore((state) => state.setFocusPerson);

  const peopleArray = useMemo(() => Object.values(snapshot.people), [snapshot.people]);
  const nameSuggestions = useMemo(() => {
    if (!name) {
      return peopleArray;
    }
    const lowerName = name.toLowerCase();
    return peopleArray.filter((person) => person.preferredName.toLowerCase().includes(lowerName));
  }, [name, peopleArray]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      return;
    }

    const newPersonId = addPerson({
      preferredName: trimmedName,
      notes: notes.trim() ? notes.trim() : undefined,
    });

    if (relatedToId) {
      const targetId = relatedToId;
      if (relationshipKind === 'child') {
        linkRelationship(newPersonId, targetId, 'child', { nature: relationshipNature });
      } else {
        linkRelationship(newPersonId, targetId, relationshipKind, { nature: relationshipNature });
        if (relationshipKind === 'spouse' || relationshipKind === 'partner') {
          linkRelationship(targetId, newPersonId, relationshipKind, { nature: relationshipNature });
        }
      }
    }

    setFocus(newPersonId);
    setFormState(initialState);
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200" htmlFor="person-name">
          Preferred name
        </label>
        <input
          id="person-name"
          type="text"
          required
          value={name}
          onChange={(event) => setFormState((prev) => ({ ...prev, name: event.target.value }))}
          className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
          placeholder="e.g. Grandma Rose"
          autoComplete="off"
          list="person-name-suggestions"
        />
        <datalist id="person-name-suggestions">
          {nameSuggestions.map((person) => (
            <option key={person.id} value={person.preferredName} />
          ))}
        </datalist>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200" htmlFor="relationship-kind">
          Relationship to
        </label>
        <div className="grid grid-cols-1 gap-2">
          <select
            id="relationship-kind"
            className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
            value={relationshipKind}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                relationshipKind: event.target.value as RelationshipKind,
              }))
            }
          >
            {relationshipKinds.map((kind) => (
              <option key={kind} value={kind}>
                {kind.charAt(0).toUpperCase() + kind.slice(1)}
              </option>
            ))}
          </select>
          <select
            id="relationship-nature"
            className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
            value={relationshipNature}
            onChange={(event) =>
              setFormState((prev) => ({
                ...prev,
                relationshipNature: event.target.value as RelationshipNature,
              }))
            }
          >
            {relationshipNatures.map((nature) => (
              <option key={nature} value={nature}>
                {nature.charAt(0).toUpperCase() + nature.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <select
          id="relationship-target"
          className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
          value={relatedToId}
          onChange={(event) =>
            setFormState((prev) => ({ ...prev, relatedToId: event.target.value as PersonId | '' }))
          }
        >
          <option value="">(Optional) pick existing person</option>
          {peopleArray.map((person) => (
            <option key={person.id} value={person.id}>
              {person.preferredName}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-200" htmlFor="person-notes">
          Notes
        </label>
        <textarea
          id="person-notes"
          rows={3}
          value={notes}
          onChange={(event) =>
            setFormState((prev) => ({
              ...prev,
              notes: event.target.value,
            }))
          }
          className="w-full rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-500/40"
          placeholder="Add context, stories, or important details."
        />
      </div>

      <button
        type="submit"
        className="w-full rounded-md bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-400"
      >
        Save person
      </button>
    </form>
  );
};

export default PersonForm;

