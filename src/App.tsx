import clsx from 'clsx';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import AppHeader from '@/components/layout/AppHeader';
import AppSidebar from '@/components/layout/AppSidebar';
import FamilyCanvas from '@/components/canvas/FamilyCanvas';
import DetailsPanel from '@/components/panels/DetailsPanel';
import { useFamilyTreeStore } from '@/state';
import useBreakpoint from '@/hooks/useBreakpoint';

interface MobileEdgePanelProps {
  side: 'left' | 'right';
  label: string;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  children: ReactNode;
}

const PANEL_WIDTH_CSS = 'min(86vw, 360px)';
const PANEL_HEIGHT_CSS = 'min(92vh, 640px)';
const TAB_WIDTH_PX = 44;
const TAB_HEIGHT_CLOSED_PX = 112;
const TAB_HEIGHT_OPEN_PX = 48;

const MobileEdgePanel = ({ side, label, open, onOpen, onClose, children }: MobileEdgePanelProps) => {
  const isLeft = side === 'left';

  const containerStyle: CSSProperties = {
    position: 'relative',
    width: open
      ? `calc(${PANEL_WIDTH_CSS} + ${TAB_WIDTH_PX}px)`
      : `${TAB_WIDTH_PX}px`,
    height: open ? PANEL_HEIGHT_CSS : `${TAB_HEIGHT_CLOSED_PX}px`,
  };

  const panelStyle: CSSProperties = {
    position: 'absolute',
    top: 0,
    bottom: 0,
    [isLeft ? 'left' : 'right']: 0,
    width: open ? PANEL_WIDTH_CSS : '0px',
    height: '100%',
    opacity: open ? 1 : 0,
    pointerEvents: open ? 'auto' : 'none',
    transition: 'width 300ms ease, opacity 300ms ease',
  };

  const buttonStyle: CSSProperties = {
    position: 'absolute',
    top: open ? '12px' : '0px',
    width: `${TAB_WIDTH_PX}px`,
    height: open ? `${TAB_HEIGHT_OPEN_PX}px` : `${TAB_HEIGHT_CLOSED_PX}px`,
    [isLeft ? 'left' : 'right']: open ? PANEL_WIDTH_CSS : '0px',
    transition:
      'left 300ms ease, right 300ms ease, top 300ms ease, height 300ms ease, background-color 300ms ease, border-color 300ms ease',
  };

  const handleToggle = () => {
    if (open) {
      onClose();
    } else {
      onOpen();
    }
  };

  return (
    <div style={containerStyle}>
      <div
        className='absolute overflow-hidden rounded-2xl border border-slate-800/70 bg-slate-950/95 shadow-2xl shadow-slate-950/40 backdrop-blur'
        style={panelStyle}
      >
        <div className='h-full w-[min(86vw,360px)]'>{children}</div>
      </div>
      <button
        type='button'
        onClick={handleToggle}
        aria-label={open ? `Close ${label.toLowerCase()} panel` : `Open ${label.toLowerCase()} panel`}
        className={clsx(
          'flex items-center justify-center border border-slate-700/70 bg-slate-900/80 text-xs font-semibold uppercase tracking-wide text-slate-100 shadow-xl shadow-slate-950/40 transition-transform duration-300 ease-out',
          isLeft ? 'rounded-r-2xl' : 'rounded-l-2xl'
        )}
        style={buttonStyle}
      >
        <span
          className={clsx(
            'select-none transition-transform duration-300 ease-out',
            open
              ? 'text-base'
              : [
                  'text-[0.7rem] font-semibold tracking-tight',
                  isLeft ? '-rotate-90 origin-bottom' : 'rotate-90 origin-bottom',
                ]
          )}
        >
          {open ? '×' : label}
        </span>
      </button>
    </div>
  );
};

const App = () => {
  const snapshot = useFamilyTreeStore((state) => state.snapshot);
  const addPerson = useFamilyTreeStore((state) => state.addPerson);

  const isDesktopSidebar = useBreakpoint('lg');
  const isDesktopDetails = useBreakpoint('xl');

  const [isBuilderOpen, setBuilderOpen] = useState(false);
  const [isDetailsOpen, setDetailsOpen] = useState(false);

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

  useEffect(() => {
    if (isDesktopSidebar && isBuilderOpen) {
      queueMicrotask(() => setBuilderOpen(false));
    }
  }, [isDesktopSidebar, isBuilderOpen]);

  useEffect(() => {
    if (isDesktopDetails && isDetailsOpen) {
      queueMicrotask(() => setDetailsOpen(false));
    }
  }, [isDesktopDetails, isDetailsOpen]);

  const overlayActive =
    (!isDesktopSidebar && isBuilderOpen) || (!isDesktopDetails && isDetailsOpen);
  const bothMobile = !isDesktopSidebar && !isDesktopDetails;

  return (
    <div className='relative flex min-h-screen bg-slate-950 text-slate-100'>
      {isDesktopSidebar && <AppSidebar />}

      <main className='flex min-h-screen flex-1 flex-col'>
        <AppHeader onAddPerson={!isDesktopSidebar ? () => setBuilderOpen(true) : undefined} />
        <section className='relative flex flex-1 overflow-hidden'>
          <div className='flex-1 overflow-hidden bg-slate-900/70'>
            <FamilyCanvas />
          </div>
          {isDesktopDetails && <DetailsPanel />}
        </section>
      </main>

      {bothMobile ? (
        <div className='fixed left-3 top-[96px] z-50 flex flex-col gap-4'>
          <MobileEdgePanel
            side='left'
            label='Builder'
            open={isBuilderOpen}
            onOpen={() => setBuilderOpen(true)}
            onClose={() => setBuilderOpen(false)}
          >
            <AppSidebar variant='mobile' />
          </MobileEdgePanel>
          <MobileEdgePanel
            side='left'
            label='Details'
            open={isDetailsOpen}
            onOpen={() => setDetailsOpen(true)}
            onClose={() => setDetailsOpen(false)}
          >
            <DetailsPanel variant='mobile' />
          </MobileEdgePanel>
        </div>
      ) : (
        <>
          {!isDesktopSidebar && (
            <div className='fixed left-3 top-1/2 z-50 -translate-y-1/2'>
              <MobileEdgePanel
                side='left'
                label='Builder'
                open={isBuilderOpen}
                onOpen={() => setBuilderOpen(true)}
                onClose={() => setBuilderOpen(false)}
              >
                <AppSidebar variant='mobile' />
              </MobileEdgePanel>
            </div>
          )}
          {!isDesktopDetails && (
            <div className='fixed right-3 top-1/2 z-50 -translate-y-1/2'>
              <MobileEdgePanel
                side='right'
                label='Details'
                open={isDetailsOpen}
                onOpen={() => setDetailsOpen(true)}
                onClose={() => setDetailsOpen(false)}
              >
                <DetailsPanel variant='mobile' />
              </MobileEdgePanel>
            </div>
          )}
        </>
      )}

      {overlayActive && (
        <button
          type='button'
          aria-label='Close panels'
          onClick={() => {
            setBuilderOpen(false);
            setDetailsOpen(false);
          }}
          className='fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity'
        />
      )}
    </div>
  );
};

export default App;
