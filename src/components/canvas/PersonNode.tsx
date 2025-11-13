import type { MouseEvent, KeyboardEvent } from 'react';
import type { PersonId } from '@/types';
import type { CanvasNode } from '@/hooks/useCanvasGraph';

interface NodePalette {
  card: string;
  badge: string;
}

interface PersonNodeProps {
  node: CanvasNode;
  palette: NodePalette;
  selected: boolean;
  isHighlighted: boolean;
  onSelect: (id: PersonId) => void;
  onFocus: (id: PersonId) => void;
}

const PersonNode = ({
  node,
  palette,
  selected,
  isHighlighted,
  onSelect,
  onFocus,
}: PersonNodeProps) => {
  const { person, kinship } = node;

  const natureTags: string[] = [];
  if (kinship.flags.inLaw) natureTags.push('In-law');
  if (kinship.flags.step) natureTags.push('Step');
  if (kinship.flags.adoptive) natureTags.push('Adoptive');
  if (kinship.flags.guardian) natureTags.push('Guardian');

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onSelect(node.id);
  };

  const handleDoubleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onFocus(node.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onFocus(node.id);
    }
    if (event.key === ' ') {
      event.preventDefault();
      onSelect(node.id);
    }
  };

  const badgeTone =
    palette.badge ??
    (kinship.isBloodRelative ? 'bg-emerald-500/20 text-emerald-100' : 'bg-slate-800/80 text-slate-200');

  const generationLabel =
    node.generation === 0
      ? 'Same generation'
      : node.generation > 0
      ? `Gen +${node.generation}`
      : `Gen ${node.generation}`;

  return (
    <button
      type="button"
      className={`group relative w-52 max-w-[224px] -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-4 pb-4 pt-10 text-left shadow-lg transition ${
        palette.card
      } ${isHighlighted ? 'shadow-brand-500/30' : 'shadow-slate-950/40'} ${
        selected ? 'ring-2 ring-brand-400/80' : 'ring-0'
      }`}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      aria-pressed={selected}
      data-node-card="true"
    >
      <span className="absolute left-1/2 top-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-slate-950 bg-slate-800 text-slate-200 shadow-inner shadow-slate-950/60">
          <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 12.5c2.485 0 4.5-2.014 4.5-4.5S14.485 3.5 12 3.5 7.5 5.514 7.5 8s2.015 4.5 4.5 4.5Zm0 1.5c-3.04 0-9 1.525-9 4.5v1c0 .552.448 1 1 1h16c.552 0 1-.448 1-1v-1c0-2.975-5.96-4.5-9-4.5Z"
              fill="currentColor"
            />
          </svg>
        </span>
      </span>

      <div className="flex flex-col gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-100">{person.preferredName}</p>
          <p className="text-[11px] uppercase tracking-wide text-slate-400">
            {kinship.formattedRelation}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 text-[10px]">
          {natureTags.length > 0 ? (
            natureTags.map((tag) => (
              <span key={tag} className={`rounded-full px-2 py-0.5 font-medium ${badgeTone}`}>
                {tag}
              </span>
            ))
          ) : (
            <span className={`rounded-full px-2 py-0.5 font-medium ${badgeTone}`}>
              {kinship.isBloodRelative ? 'Blood' : 'Extended'}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>Depth {kinship.distance}</span>
          <span>{generationLabel}</span>
        </div>
      </div>
    </button>
  );
};

export default PersonNode;


