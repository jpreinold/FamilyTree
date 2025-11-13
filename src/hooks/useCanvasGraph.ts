import { useMemo } from 'react';
import type { FamilyTreeSnapshot, PersonId, PersonRecord } from '@/types';
import type { KinshipInfo, KinshipMap } from '@/state/relations';

const ROW_SPACING = 220;
const COLUMN_SPACING = 240;
const MARGIN = 240;

export interface CanvasNode {
  id: PersonId;
  person: PersonRecord;
  kinship: KinshipInfo;
  x: number;
  y: number;
  generation: number;
  hidden: boolean;
  isFocus: boolean;
  isImmediate: boolean;
}

export interface CanvasEdge {
  id: string;
  from: PersonId;
  to: PersonId;
  type: 'parent-child' | 'spouse' | 'partner';
}

export interface CanvasBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  margin: number;
}

export interface CanvasGraphResult {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  bounds: CanvasBounds;
  focusId: PersonId | null;
}

interface CanvasGraphOptions {
  depthLimit: number;
}

const DEFAULT_BOUNDS: CanvasBounds = {
  minX: -MARGIN,
  maxX: MARGIN,
  minY: -MARGIN,
  maxY: MARGIN,
  width: MARGIN * 2,
  height: MARGIN * 2,
  margin: MARGIN,
};

const isImmediateRelative = (info: KinshipInfo) => {
  if (!info) {
    return false;
  }
  if (info.distance <= 1) {
    return true;
  }
  if (info.baseRelation === 'Sibling') {
    return true;
  }
  if (info.baseRelation === 'Parent' || info.baseRelation === 'Child') {
    return true;
  }
  return false;
};

const getGenerationRow = (generation: number) => generation;

const buildNodes = (
  snapshot: FamilyTreeSnapshot,
  kinshipMap: KinshipMap,
  depthLimit: number
): CanvasNode[] => {
  const focusId = snapshot.focusPersonId;
  const peopleEntries = Object.entries(snapshot.people);

  if (!focusId || !snapshot.people[focusId]) {
    return peopleEntries.map(([id, person]) => ({
      id: id as PersonId,
      person,
      kinship: kinshipMap[id as PersonId],
      x: 0,
      y: 0,
      generation: 0,
      hidden: false,
      isFocus: false,
      isImmediate: false,
    }));
  }

  const rows = new Map<number, CanvasNode[]>();

  for (const [id, person] of peopleEntries) {
    const kinship = kinshipMap[id as PersonId];
    if (!kinship || kinship.distance === Number.POSITIVE_INFINITY) {
      continue;
    }

    const generation = getGenerationRow(kinship.generationDelta);
    const rowItems = rows.get(generation);
    const node: CanvasNode = {
      id: id as PersonId,
      person,
      kinship,
      x: 0,
      y: generation * ROW_SPACING,
      generation,
      hidden: depthLimit > 0 && kinship.distance > depthLimit && id !== focusId,
      isFocus: id === focusId,
      isImmediate: isImmediateRelative(kinship),
    };

    if (rowItems) {
      rowItems.push(node);
    } else {
      rows.set(generation, [node]);
    }
  }

  const nodes: CanvasNode[] = [];

  for (const row of rows.values()) {
    row.sort((a, b) => {
      if (a.isFocus) {
        return -1;
      }
      if (b.isFocus) {
        return 1;
      }
      if (a.kinship.distance !== b.kinship.distance) {
        return a.kinship.distance - b.kinship.distance;
      }
      return a.person.preferredName.localeCompare(b.person.preferredName);
    });

    const count = row.length;
    const centerOffset = (count - 1) / 2;

    row.forEach((node, index) => {
      node.x = (index - centerOffset) * COLUMN_SPACING;
      nodes.push(node);
    });
  }

  return nodes;
};

const buildEdges = (
  snapshot: FamilyTreeSnapshot,
  visibleNodeIds: Set<PersonId>
): CanvasEdge[] => {
  const edges: CanvasEdge[] = [];
  const seenParentChild = new Set<string>();
  const seenPartners = new Set<string>();

  for (const edge of snapshot.relationships) {
    if (edge.kind === 'parent' || edge.kind === 'child') {
      const parentId = edge.kind === 'parent' ? edge.sourceId : edge.targetId;
      const childId = edge.kind === 'parent' ? edge.targetId : edge.sourceId;
      if (!visibleNodeIds.has(parentId) || !visibleNodeIds.has(childId)) {
        continue;
      }
      const key = `${parentId}:${childId}`;
      if (seenParentChild.has(key)) {
        continue;
      }
      seenParentChild.add(key);
      edges.push({
        id: `pc-${key}`,
        from: parentId,
        to: childId,
        type: 'parent-child',
      });
      continue;
    }

    if (edge.kind === 'spouse' || edge.kind === 'partner') {
      const ids: [PersonId, PersonId] = [edge.sourceId, edge.targetId];
      if (!visibleNodeIds.has(ids[0]) || !visibleNodeIds.has(ids[1])) {
        continue;
      }
      const sorted = [...ids].sort();
      const key = `${edge.kind}-${sorted[0]}-${sorted[1]}`;
      if (seenPartners.has(key)) {
        continue;
      }
      seenPartners.add(key);
      edges.push({
        id: key,
        from: ids[0],
        to: ids[1],
        type: edge.kind,
      });
    }
  }

  return edges;
};

const computeBounds = (nodes: CanvasNode[]): CanvasBounds => {
  if (!nodes.length) {
    return DEFAULT_BOUNDS;
  }

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (const node of nodes) {
    minX = Math.min(minX, node.x);
    maxX = Math.max(maxX, node.x);
    minY = Math.min(minY, node.y);
    maxY = Math.max(maxY, node.y);
  }

  return {
    minX: minX - MARGIN,
    maxX: maxX + MARGIN,
    minY: minY - MARGIN,
    maxY: maxY + MARGIN,
    width: maxX - minX + MARGIN * 2,
    height: maxY - minY + MARGIN * 2,
    margin: MARGIN,
  };
};

export const useCanvasGraph = (
  snapshot: FamilyTreeSnapshot,
  kinshipMap: KinshipMap,
  options: CanvasGraphOptions
): CanvasGraphResult =>
  useMemo(() => {
    const nodes = buildNodes(snapshot, kinshipMap, options.depthLimit);
    const bounds = computeBounds(nodes);
    const visibleNodeIds = new Set(nodes.filter((node) => !node.hidden).map((node) => node.id));
    const edges = buildEdges(snapshot, visibleNodeIds);

    return {
      nodes,
      edges,
      bounds,
      focusId: snapshot.focusPersonId ?? null,
    };
  }, [kinshipMap, options.depthLimit, snapshot]);


