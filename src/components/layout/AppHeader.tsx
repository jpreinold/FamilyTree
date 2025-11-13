import { useFamilyTreeStore } from '@/state';

const placeholderAction = () => {
  console.info('Action not yet implemented.');
};

interface AppHeaderProps {
  onAddPerson?: () => void;
}

export const AppHeader = ({ onAddPerson }: AppHeaderProps) => {
  const totalPeople = useFamilyTreeStore((state) => Object.keys(state.snapshot.people).length);

  return (
    <header className="flex items-center justify-between border-b border-slate-800/70 bg-slate-900/70 px-6 py-4 backdrop-blur">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-500/20 text-brand-200">
          <span className="text-lg font-semibold">FT</span>
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-100">Family Tree Explorer</p>
          <p className="text-sm text-slate-400">
            {totalPeople ? `${totalPeople} people mapped` : 'Begin mapping your family'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={placeholderAction}
          className="rounded-md border border-slate-700/70 bg-slate-900/70 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800/70"
        >
          Theme
        </button>
        <button
          type="button"
          onClick={onAddPerson ?? placeholderAction}
          className="rounded-md bg-brand-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-400"
        >
          Add Person
        </button>
      </div>
    </header>
  );
};

export default AppHeader;

