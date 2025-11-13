import type { PersonId, PersonRecord, RelationshipEdge } from '@/types';

interface PersonCardProps {
  person: PersonRecord;
  focusPersonId: PersonId | null;
  relationships: RelationshipEdge[];
  onFocus: (id: PersonId) => void;
  onRemove: (id: PersonId) => void;
  disableRemove?: boolean;
}

const relationshipBadge = (person: PersonRecord, focusPersonId: PersonId | null) => {
  if (!focusPersonId) {
    return 'Not focused';
  }
  if (focusPersonId === person.id) {
    return 'Focus person';
  }
  return 'Relationship insights coming soon';
};

export const PersonCard = ({
  person,
  focusPersonId,
  relationships,
  onFocus,
  onRemove,
  disableRemove,
}: PersonCardProps) => {
  const connectionCount = relationships.filter(
    (edge) => edge.sourceId === person.id || edge.targetId === person.id
  ).length;

  return (
    <div className="group rounded-lg border border-slate-800/60 bg-slate-900/60 p-4 transition hover:border-brand-400/60 hover:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onFocus(person.id)}
          className="text-left text-base font-semibold text-slate-100 transition hover:text-brand-200"
        >
          {person.preferredName}
        </button>
        <span className="rounded-full bg-slate-800/80 px-3 py-1 text-xs font-medium text-slate-300">
          {connectionCount} links
        </span>
      </div>
      <p className="mt-2 text-xs font-medium text-brand-200/80">
        {relationshipBadge(person, focusPersonId)}
      </p>
      {person.notes ? (
        <p className="mt-3 text-sm text-slate-300 leading-relaxed">{person.notes}</p>
      ) : (
        <p className="mt-3 text-sm text-slate-400">Add notes to personalize this profile.</p>
      )}
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <span>
          Added {new Date(person.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </span>
        <button
          type="button"
          onClick={() => onRemove(person.id)}
          disabled={disableRemove}
          className="rounded-md border border-transparent px-2 py-1 font-medium text-rose-300 transition hover:border-rose-500/40 hover:text-rose-200 disabled:cursor-not-allowed disabled:text-slate-500"
        >
          Remove
        </button>
      </div>
    </div>
  );
};

export default PersonCard;

