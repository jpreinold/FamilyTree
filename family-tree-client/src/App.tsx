import { useEffect, useMemo } from 'react';
import AppHeader from '@/components/layout/AppHeader';
import AppSidebar from '@/components/layout/AppSidebar';
import FamilyCanvas from '@/components/canvas/FamilyCanvas';
import DetailsPanel from '@/components/panels/DetailsPanel';
import { useFamilyTreeStore } from '@/state';

const App = () => {
  const snapshot = useFamilyTreeStore((state) => state.snapshot);
  const addPerson = useFamilyTreeStore((state) => state.addPerson);

  const shouldSeedDefault = useMemo(() => {
    return !snapshot.focusPersonId && Object.keys(snapshot.people).length === 0;
  }, [snapshot.focusPersonId, snapshot.people]);

  useEffect(() => {
    if (!shouldSeedDefault) {
      return;
    }

    addPerson({
      preferredName: 'You',
      gender: 'unspecified',
    });
  }, [addPerson, shouldSeedDefault]);

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <AppSidebar />
      <main className="flex min-h-screen flex-1 flex-col">
        <AppHeader />
        <section className="flex flex-1 overflow-hidden">
          <div className="flex-1 overflow-hidden bg-slate-900/70">
            <FamilyCanvas />
          </div>
          <DetailsPanel />
        </section>
      </main>
    </div>
  );
};

export default App;
