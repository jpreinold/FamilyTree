import PersonForm from '@/components/forms/PersonForm';
import PeopleList from '@/components/people/PeopleList';

export const AppSidebar = () => {
  return (
    <aside className="hidden w-80 flex-col border-r border-slate-800/60 bg-slate-950/70 backdrop-blur lg:flex">
      <div className="border-b border-slate-800/60 px-6 py-5">
        <h2 className="text-base font-semibold text-slate-100">Family Builder</h2>
        <p className="mt-1 text-sm text-slate-400">
          Add new relatives, define relationships, and manage your tree.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
        <section className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-200">New family member</h3>
          <PersonForm />
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-200">People in tree</h3>
            <span className="text-xs text-slate-400">Scrollable list</span>
          </div>
          <PeopleList />
        </section>
      </div>
    </aside>
  );
};

export default AppSidebar;

