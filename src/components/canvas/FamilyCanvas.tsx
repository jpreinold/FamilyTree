import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import type { PersonId } from '@/types';
import { useFamilyTreeSnapshot, useFamilyTreeStore } from '@/state';
import { useKinshipMap } from '@/state/hooks';
import { useCanvasGraph, type CanvasNode } from '@/hooks/useCanvasGraph';
import PersonNode from './PersonNode';
import RelationshipExplorer from '@/components/explorer/RelationshipExplorer';

type ColorMode = 'relationship' | 'nature';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const DEPTH_OPTIONS = [1, 2, 3, 4, 5, 6];

const wheelScaleFactor = (deltaY: number) => (deltaY > 0 ? 0.9 : 1.1);

const getPalette = (node: CanvasNode, colorMode: ColorMode) => {
  if (node.isFocus) {
    return {
      card: 'bg-brand-500/15 border-brand-400/70 shadow-brand-500/20',
      badge: 'bg-brand-500 text-brand-100',
    };
  }

  if (colorMode === 'nature') {
    if (node.kinship.flags.guardian) {
      return {
        card: 'bg-fuchsia-500/15 border-fuchsia-400/50',
        badge: 'bg-fuchsia-500 text-white',
      };
    }
    if (node.kinship.flags.step) {
      return {
        card: 'bg-violet-500/15 border-violet-400/50',
        badge: 'bg-violet-500 text-white',
      };
    }
    if (node.kinship.flags.adoptive) {
      return {
        card: 'bg-sky-500/15 border-sky-400/50',
        badge: 'bg-sky-500 text-white',
      };
    }
    if (node.kinship.flags.inLaw) {
      return {
        card: 'bg-amber-500/15 border-amber-400/60',
        badge: 'bg-amber-500 text-slate-900',
      };
    }
    return {
      card: 'bg-emerald-500/10 border-emerald-400/40',
      badge: 'bg-emerald-500 text-emerald-950',
    };
  }

  if (node.isImmediate) {
    return {
      card: 'bg-brand-500/10 border-brand-400/50',
      badge: 'bg-brand-500 text-brand-100',
    };
  }

  if (node.kinship.isBloodRelative) {
    return {
      card: 'bg-emerald-500/10 border-emerald-400/30',
      badge: 'bg-emerald-500 text-emerald-950',
    };
  }

  if (node.kinship.flags.inLaw) {
    return {
      card: 'bg-amber-500/10 border-amber-400/40',
      badge: 'bg-amber-500 text-slate-900',
    };
  }

  if (node.kinship.flags.step || node.kinship.flags.adoptive) {
    return {
      card: 'bg-sky-500/10 border-sky-400/40',
      badge: 'bg-sky-500 text-white',
    };
  }

  return {
    card: 'bg-slate-900/70 border-slate-700/70',
    badge: 'bg-slate-700 text-slate-200',
  };
};

export const FamilyCanvas = () => {
  const snapshot = useFamilyTreeSnapshot();
  const kinshipMap = useKinshipMap();
  const setFocus = useFamilyTreeStore((state) => state.setFocusPerson);

  const [depthLimit, setDepthLimit] = useState(3);
  const [colorMode, setColorMode] = useState<ColorMode>('relationship');
  const [selectedId, setSelectedId] = useState<PersonId | null>(snapshot.focusPersonId ?? null);
  const [scale, setScale] = useState(1);
  const [translation, setTranslation] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const panState = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    pointerId: number;
  } | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);

  const graph = useCanvasGraph(snapshot, kinshipMap, { depthLimit });

  useEffect(() => {
    setSelectedId(snapshot.focusPersonId ?? null);
    setTranslation({ x: 0, y: 0 });
    setScale(1);
  }, [snapshot.focusPersonId]);

  useEffect(() => {
    setTranslation({ x: 0, y: 0 });
  }, [depthLimit]);

  const focusName = useMemo(() => {
    if (!snapshot.focusPersonId) {
      return null;
    }
    return snapshot.people[snapshot.focusPersonId]?.preferredName ?? null;
  }, [snapshot.focusPersonId, snapshot.people]);

  const visibleNodes = useMemo(
    () => graph.nodes.filter((node) => !node.hidden),
    [graph.nodes]
  );

  const focusCoordinate = useMemo(
    () => ({
      x: -graph.bounds.minX,
      y: -graph.bounds.minY,
    }),
    [graph.bounds.minX, graph.bounds.minY]
  );

  const centeringOffset = useMemo(
    () => ({
      x: -(focusCoordinate.x - graph.bounds.width / 2),
      y: -(focusCoordinate.y - graph.bounds.height / 2),
    }),
    [focusCoordinate.x, focusCoordinate.y, graph.bounds.width, graph.bounds.height]
  );

  const positionMap = useMemo(() => {
    const entries: [PersonId, { x: number; y: number }][] = visibleNodes.map((node) => [
      node.id,
      {
        x: node.x + focusCoordinate.x,
        y: node.y + focusCoordinate.y,
      },
    ]);
    return new Map(entries);
  }, [focusCoordinate.x, focusCoordinate.y, visibleNodes]);

  const filteredEdges = useMemo(
    () => graph.edges.filter((edge) => positionMap.has(edge.from) && positionMap.has(edge.to)),
    [graph.edges, positionMap]
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!(event.target instanceof HTMLElement)) {
      return;
    }
    if (event.target.closest('[data-node-card="true"]')) {
      return;
    }
    panState.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: translation.x,
      originY: translation.y,
      pointerId: event.pointerId,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!panState.current || panState.current.pointerId !== event.pointerId) {
      return;
    }
    const deltaX = event.clientX - panState.current.startX;
    const deltaY = event.clientY - panState.current.startY;
    setTranslation({
      x: panState.current.originX + deltaX,
      y: panState.current.originY + deltaY,
    });
  };

  const endPan = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (panState.current && panState.current.pointerId === event.pointerId) {
      event.currentTarget.releasePointerCapture(event.pointerId);
      panState.current = null;
      setIsPanning(false);
    }
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const factor = wheelScaleFactor(event.deltaY);
    setScale((prev) => clamp(prev * factor, 0.4, 2.4));
  };

  const handleSelect = (id: PersonId) => {
    setSelectedId(id);
  };

  const handleFocus = (id: PersonId) => {
    setFocus(id);
  };

  const toggleColorMode = () => {
    setColorMode((prev) => (prev === 'relationship' ? 'nature' : 'relationship'));
  };

  const depthLabel = depthLimit >= DEPTH_OPTIONS.length ? 'Max' : depthLimit.toString();

  return (
    <div
      ref={canvasRef}
      className="relative flex h-full w-full overflow-hidden bg-slate-950"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPan}
      onPointerLeave={(event) => {
        if (panState.current) {
          endPan(event as unknown as ReactPointerEvent<HTMLDivElement>);
        }
      }}
      onPointerCancel={endPan}
      onWheel={handleWheel}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(99,102,241,0.06),transparent_65%)]" />

      <div className="absolute left-4 top-4 z-30 flex flex-col gap-3 rounded-xl border border-slate-800/70 bg-slate-950/80 p-4 text-xs text-slate-300 shadow-lg shadow-slate-950/40 backdrop-blur">
        <div>
          <p className="text-sm font-semibold text-slate-100">Focus</p>
          <p className="text-xs text-slate-400">{focusName ?? 'No person selected'}</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="text-slate-400">Depth</span>
            <select
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-100"
              value={depthLimit}
              onChange={(event) => setDepthLimit(Number(event.target.value))}
            >
              {DEPTH_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={toggleColorMode}
            className="rounded-md border border-slate-700/80 bg-slate-900/80 px-3 py-1 text-xs font-medium text-slate-100 transition hover:border-brand-400/70 hover:text-brand-200"
          >
            {colorMode === 'relationship' ? 'Color: relation' : 'Color: nature'}
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <span className="rounded-full bg-slate-800 px-2 py-0.5">Click</span>
          highlight &middot; <span className="rounded-full bg-slate-800 px-2 py-0.5">Double click</span>{' '}
          set focus &middot; Drag background to pan, scroll to zoom
        </div>
      </div>

      <div className="absolute right-4 top-4 z-30 w-[320px] max-w-[90vw]">
        <RelationshipExplorer onHighlight={setSelectedId} />
      </div>

      <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2 rounded-full border border-slate-800/70 bg-slate-950/80 px-4 py-1 text-xs text-slate-400 shadow-lg shadow-slate-950/40 backdrop-blur">
        Showing connections up to depth{' '}
        <span className="font-semibold text-slate-100">{depthLabel}</span> ({visibleNodes.length}{' '}
        people)
      </div>

      <div className={`absolute inset-0 ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}>
        <div
          className="absolute left-1/2 top-1/2"
          style={{
            transform: `translate(-50%, -50%) translate(${centeringOffset.x + translation.x}px, ${
              centeringOffset.y + translation.y
            }px)`,
          }}
        >
          <div
            className="relative origin-center"
            style={{
              width: Math.max(graph.bounds.width, 400),
              height: Math.max(graph.bounds.height, 400),
              transform: `scale(${scale})`,
            }}
          >
            <svg
              className="absolute left-0 top-0 h-full w-full pointer-events-none"
              viewBox={`0 0 ${Math.max(graph.bounds.width, 400)} ${Math.max(graph.bounds.height, 400)}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {filteredEdges.map((edge) => {
                const from = positionMap.get(edge.from);
                const to = positionMap.get(edge.to);
                if (!from || !to) {
                  return null;
                }

                const stroke =
                  edge.type === 'parent-child'
                    ? 'rgba(148, 163, 184, 0.35)'
                    : edge.type === 'spouse'
                    ? 'rgba(251, 191, 36, 0.45)'
                    : 'rgba(129, 140, 248, 0.45)';

                return (
                  <line
                    key={edge.id}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={stroke}
                    strokeWidth={2.4}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>

            <div className="absolute left-0 top-0 h-full w-full">
              {visibleNodes.map((node) => {
                const palette = getPalette(node, colorMode);
                const coords = positionMap.get(node.id);
                if (!coords) {
                  return null;
                }

                return (
                  <div
                    key={node.id}
                    className="absolute"
                    style={{
                      left: coords.x,
                      top: coords.y,
                    }}
                  >
                    <PersonNode
                      node={node}
                      palette={palette}
                      selected={selectedId === node.id}
                      onSelect={handleSelect}
                      onFocus={handleFocus}
                      isHighlighted={selectedId === node.id || node.isImmediate || node.isFocus}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FamilyCanvas;

