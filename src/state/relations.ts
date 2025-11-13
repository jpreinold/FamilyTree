import type { FamilyTreeSnapshot, PersonId, RelationshipKind, RelationshipNature } from '@/types';

type ConnectionKind = RelationshipKind | 'parent' | 'child';

type DirectionalConnectionKind = ConnectionKind;

export interface GraphConnection {
  to: PersonId;
  type: DirectionalConnectionKind;
  nature?: RelationshipNature;
  edgeId?: string;
}

export interface KinshipPathStep extends GraphConnection {
  from: PersonId;
}

export interface KinshipInfo {
  personId: PersonId;
  path: KinshipPathStep[];
  baseRelation: string;
  formattedRelation: string;
  isBloodRelative: boolean;
  generationDelta: number;
  distance: number;
  flags: {
    inLaw: boolean;
    adoptive: boolean;
    step: boolean;
    guardian: boolean;
  };
}

export type KinshipMap = Record<PersonId, KinshipInfo>;

interface PendingRelationship {
  sourceId: PersonId;
  targetId: PersonId;
  kind: RelationshipKind;
}

const IN_LAW_NATURES: RelationshipNature[] = ['in-law'];
const STEP_NATURES: RelationshipNature[] = ['step'];
const ADOPTIVE_NATURES: RelationshipNature[] = ['adoptive'];
const GUARDIAN_NATURES: RelationshipNature[] = ['guardian'];
const PARENTAL_KINDS: RelationshipKind[] = ['parent', 'child'];

const isBiologicalNature = (nature?: RelationshipNature) =>
  nature === undefined ||
  (!IN_LAW_NATURES.includes(nature) &&
    !ADOPTIVE_NATURES.includes(nature) &&
    !STEP_NATURES.includes(nature) &&
    !GUARDIAN_NATURES.includes(nature));

const zeroIfNaN = (value: number) => (Number.isNaN(value) ? 0 : value);

const ordinal = (degree: number) => {
  const ordinals = [
    'zeroth',
    'first',
    'second',
    'third',
    'fourth',
    'fifth',
    'sixth',
    'seventh',
    'eighth',
    'ninth',
    'tenth',
    'eleventh',
    'twelfth',
  ];

  if (degree < ordinals.length) {
    return ordinals[degree];
  }

  const suffix = (() => {
    const mod100 = degree % 100;
    const mod10 = degree % 10;

    if (mod100 >= 11 && mod100 <= 13) {
      return 'th';
    }

    switch (mod10) {
      case 1:
        return 'st';
      case 2:
        return 'nd';
      case 3:
        return 'rd';
      default:
        return 'th';
    }
  })();

  return `${degree}${suffix}`;
};

const removedLabel = (count: number) => {
  if (count <= 0) {
    return '';
  }
  if (count === 1) {
    return 'once removed';
  }
  if (count === 2) {
    return 'twice removed';
  }
  return `${count} times removed`;
};

const connect = (
  connections: Map<PersonId, GraphConnection[]>,
  from: PersonId,
  to: PersonId,
  type: DirectionalConnectionKind,
  nature: RelationshipNature | undefined,
  edgeId: string
) => {
  const list = connections.get(from);
  const connection: GraphConnection = {
    to,
    type,
    nature,
    edgeId,
  };
  if (list) {
    list.push(connection);
  } else {
    connections.set(from, [connection]);
  }
};

const buildConnections = (snapshot: FamilyTreeSnapshot) => {
  const connections = new Map<PersonId, GraphConnection[]>();

  for (const edge of snapshot.relationships) {
    switch (edge.kind) {
      case 'parent': {
        connect(connections, edge.sourceId, edge.targetId, 'child', edge.nature, edge.id);
        connect(connections, edge.targetId, edge.sourceId, 'parent', edge.nature, edge.id);
        break;
      }
      case 'child': {
        connect(connections, edge.sourceId, edge.targetId, 'parent', edge.nature, edge.id);
        connect(connections, edge.targetId, edge.sourceId, 'child', edge.nature, edge.id);
        break;
      }
      case 'spouse':
      case 'partner': {
        connect(connections, edge.sourceId, edge.targetId, edge.kind, edge.nature, edge.id);
        connect(connections, edge.targetId, edge.sourceId, edge.kind, edge.nature, edge.id);
        break;
      }
      case 'sibling': {
        connect(connections, edge.sourceId, edge.targetId, 'sibling', edge.nature, edge.id);
        connect(connections, edge.targetId, edge.sourceId, 'sibling', edge.nature, edge.id);
        break;
      }
      default:
        break;
    }
  }

  return connections;
};

const clonePath = (path: KinshipPathStep[], connection: GraphConnection, from: PersonId) => {
  return [...path, { ...connection, from }];
};

const comparePaths = (existing?: KinshipPathStep[], candidate?: KinshipPathStep[]) => {
  if (!candidate) {
    return -1;
  }
  if (!existing) {
    return 1;
  }

  if (candidate.length < existing.length) {
    return 1;
  }
  if (candidate.length > existing.length) {
    return -1;
  }

  const candidateSpouseSteps = candidate.filter(
    (step) => step.type === 'spouse' || step.type === 'partner'
  ).length;
  const existingSpouseSteps = existing.filter(
    (step) => step.type === 'spouse' || step.type === 'partner'
  ).length;

  if (candidateSpouseSteps < existingSpouseSteps) {
    return 1;
  }
  if (candidateSpouseSteps > existingSpouseSteps) {
    return -1;
  }

  const candidateNonBiological = candidate.filter(
    (step) => !isBiologicalNature(step.nature)
  ).length;
  const existingNonBiological = existing.filter(
    (step) => !isBiologicalNature(step.nature)
  ).length;

  if (candidateNonBiological < existingNonBiological) {
    return 1;
  }
  if (candidateNonBiological > existingNonBiological) {
    return -1;
  }

  return 0;
};

const exploreKinshipPaths = (
  snapshot: FamilyTreeSnapshot,
  focusId: PersonId
): Map<PersonId, KinshipPathStep[]> => {
  const connections = buildConnections(snapshot);
  const visited = new Map<PersonId, KinshipPathStep[]>();
  const queue: PersonId[] = [];

  visited.set(focusId, []);
  queue.push(focusId);

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId) {
      continue;
    }

    const currentPath = visited.get(currentId) ?? [];
    const neighbors = connections.get(currentId);
    if (!neighbors) {
      continue;
    }

    for (const connection of neighbors) {
      const nextPath = clonePath(currentPath, connection, currentId);
      const existing = visited.get(connection.to);
      const comparison = comparePaths(existing, nextPath);
      if (comparison === 1) {
        visited.set(connection.to, nextPath);
        queue.push(connection.to);
      }
    }
  }

  return visited;
};

const isSpousalStep = (step: KinshipPathStep) =>
  step.type === 'spouse' || step.type === 'partner';

const stripSpousalSteps = (path: KinshipPathStep[]) => path.filter((step) => !isSpousalStep(step));

const countSteps = (path: KinshipPathStep[]) => {
  let up = 0;
  let down = 0;
  let sibling = 0;
  let spouse = 0;

  for (const step of path) {
    switch (step.type) {
      case 'parent':
        up += 1;
        break;
      case 'child':
        down += 1;
        break;
      case 'sibling':
        sibling += 1;
        up += 1;
        down += 1;
        break;
      case 'spouse':
      case 'partner':
        spouse += 1;
        break;
      default:
        break;
    }
  }

  return {
    up,
    down,
    sibling,
    spouse,
  };
};

const formatAncestorLabel = (up: number) => {
  if (up === 1) {
    return 'Parent';
  }
  if (up === 2) {
    return 'Grandparent';
  }
  const greatCount = up - 2;
  return `${'Great-'.repeat(greatCount)}Grandparent`;
};

const formatDescendantLabel = (down: number) => {
  if (down === 1) {
    return 'Child';
  }
  if (down === 2) {
    return 'Grandchild';
  }
  const greatCount = down - 2;
  return `${'Great-'.repeat(greatCount)}Grandchild`;
};

const formatAuntUncleLabel = (up: number) => {
  if (up <= 1) {
    return 'Relative';
  }
  if (up === 2) {
    return 'Aunt/Uncle';
  }
  const greatCount = up - 2;
  const prefix = greatCount > 1 ? 'Great-'.repeat(greatCount - 1) : '';
  return `${prefix}Great-Aunt/Uncle`;
};

const formatNieceNephewLabel = (down: number) => {
  if (down <= 1) {
    return 'Relative';
  }
  if (down === 2) {
    return 'Niece/Nephew';
  }
  const extra = down - 2;
  if (extra === 1) {
    return 'Grand-Niece/Nephew';
  }
  const prefix = 'Great-'.repeat(extra - 1);
  return `${prefix}Grand-Niece/Nephew`;
};

const formatCousinLabel = (up: number, down: number) => {
  const degree = Math.min(up, down) - 1;
  const removal = Math.abs(up - down);

  if (degree < 1) {
    return 'Relative';
  }

  const ordinalDegree = ordinal(degree);
  const suffix = removedLabel(removal);

  return suffix ? `${ordinalDegree} cousin ${suffix}` : `${ordinalDegree} cousin`;
};

const deriveBaseRelation = (path: KinshipPathStep[]): string => {
  if (!path.length) {
    return 'Self';
  }

  if (path.length === 1) {
    switch (path[0].type) {
      case 'parent':
        return 'Parent';
      case 'child':
        return 'Child';
      case 'spouse':
        return 'Spouse';
      case 'partner':
        return 'Partner';
      case 'sibling':
        return 'Sibling';
      default:
        return 'Relative';
    }
  }

  const generationalPath = stripSpousalSteps(path);
  const { up, down, sibling } = countSteps(generationalPath);
  const generationDelta = down - up;

  if (!generationalPath.length) {
    return 'Relative';
  }

  if (up > 0 && down === 0) {
    return formatAncestorLabel(up);
  }

  if (down > 0 && up === 0) {
    return formatDescendantLabel(down);
  }

  if (sibling > 0 && generationalPath.length === 2) {
    return 'Sibling';
  }

  if (up === 1 && down === 1 && generationalPath.length === 2) {
    return 'Sibling';
  }

  if (generationDelta === -1 && up >= 2 && down >= 1) {
    return formatAuntUncleLabel(up);
  }

  if (generationDelta === 1 && down >= 2 && up >= 1) {
    return formatNieceNephewLabel(down);
  }

  if (up >= 2 && down >= 2) {
    return formatCousinLabel(up, down);
  }

  return 'Relative';
};

const formatWithQualifiers = (base: string, flags: KinshipInfo['flags'], path: KinshipPathStep[]) => {
  if (base === 'Self') {
    return base;
  }

  const hasSpouseStep = path.some((step) => step.type === 'spouse' || step.type === 'partner');
  const isDirectSpouse = base === 'Spouse' || base === 'Partner';

  let prefix = '';

  if (flags.guardian) {
    prefix = 'Guardian';
  } else if (flags.step) {
    prefix = 'Step';
  } else if (flags.adoptive) {
    prefix = 'Adoptive';
  }

  let result = prefix ? `${prefix} ${base}` : base;

  const shouldMarkInLaw =
    flags.inLaw || (hasSpouseStep && !isDirectSpouse && !flags.guardian && !flags.step && !flags.adoptive);

  if (shouldMarkInLaw && !isDirectSpouse) {
    result = `${result} in-law`;
  }

  return result.trim();
};

const deriveFlags = (path: KinshipPathStep[]): KinshipInfo['flags'] => {
  let inLaw = false;
  let adoptive = false;
  let step = false;
  let guardian = false;

  for (const stepInfo of path) {
    const nature = stepInfo.nature;
    if (!nature) {
      continue;
    }
    if (IN_LAW_NATURES.includes(nature)) {
      inLaw = true;
    }
    if (ADOPTIVE_NATURES.includes(nature)) {
      adoptive = true;
    }
    if (STEP_NATURES.includes(nature)) {
      step = true;
    }
    if (GUARDIAN_NATURES.includes(nature)) {
      guardian = true;
    }
  }

  const hasSpouse = path.some((stepInfo) => stepInfo.type === 'spouse' || stepInfo.type === 'partner');
  if (hasSpouse && path.length > 1) {
    inLaw = true;
  }

  return { inLaw, adoptive, step, guardian };
};

const isBloodRelativePath = (path: KinshipPathStep[]): boolean => {
  if (!path.length) {
    return true;
  }

  const hasGenerationalLink = path.some(
    (step) => step.type === 'parent' || step.type === 'child' || step.type === 'sibling'
  );

  if (!hasGenerationalLink) {
    return false;
  }

  for (const step of path) {
    if (step.type === 'spouse' || step.type === 'partner') {
      return false;
    }
    if (!isBiologicalNature(step.nature)) {
      return false;
    }
  }

  return true;
};

export const computeKinshipMap = (
  snapshot: FamilyTreeSnapshot,
  focusId: PersonId | null
): KinshipMap => {
  if (!focusId || !snapshot.people[focusId]) {
    const kinshipMap: KinshipMap = {};
    for (const personId of Object.keys(snapshot.people)) {
      kinshipMap[personId] = {
        personId,
        path: [],
        baseRelation: 'Unrelated',
        formattedRelation: 'Unrelated',
        isBloodRelative: false,
        generationDelta: 0,
        distance: Number.POSITIVE_INFINITY,
        flags: { inLaw: false, adoptive: false, step: false, guardian: false },
      };
    }
    return kinshipMap;
  }

  const visited = exploreKinshipPaths(snapshot, focusId);
  const kinshipMap: KinshipMap = {};

  for (const personId of Object.keys(snapshot.people)) {
    const path = visited.get(personId);
    if (!path) {
      kinshipMap[personId] = {
        personId,
        path: [],
        baseRelation: personId === focusId ? 'Self' : 'Unrelated',
        formattedRelation: personId === focusId ? 'Self' : 'Unrelated',
        isBloodRelative: false,
        generationDelta: 0,
        distance: personId === focusId ? 0 : Number.POSITIVE_INFINITY,
        flags: { inLaw: false, adoptive: false, step: false, guardian: false },
      };
      continue;
    }

    const flags = deriveFlags(path);
    const baseRelation = deriveBaseRelation(path);
    const formattedRelation = formatWithQualifiers(baseRelation, flags, path);
  const generationalPath = stripSpousalSteps(path);
  const { up, down } = countSteps(generationalPath);

    kinshipMap[personId] = {
      personId,
      path,
      baseRelation,
      formattedRelation,
      isBloodRelative: isBloodRelativePath(path),
      generationDelta: zeroIfNaN(down - up),
      distance: path.length,
      flags,
    };
  }

  return kinshipMap;
};

const collectParents = (snapshot: FamilyTreeSnapshot) => {
  const parents = new Map<PersonId, Set<PersonId>>();

  const addParent = (childId: PersonId, parentId: PersonId) => {
    if (childId === parentId) {
      return;
    }
    const existing = parents.get(childId);
    if (existing) {
      existing.add(parentId);
    } else {
      parents.set(childId, new Set([parentId]));
    }
  };

  for (const edge of snapshot.relationships) {
    if (!PARENTAL_KINDS.includes(edge.kind)) {
      continue;
    }
    if (edge.kind === 'parent') {
      addParent(edge.targetId, edge.sourceId);
    } else if (edge.kind === 'child') {
      addParent(edge.sourceId, edge.targetId);
    }
  }

  return parents;
};

const hasAncestor = (
  parentsMap: Map<PersonId, Set<PersonId>>,
  startId: PersonId,
  candidateAncestorId: PersonId
) => {
  const queue: PersonId[] = [];
  const visited = new Set<PersonId>();

  if (startId === candidateAncestorId) {
    return true;
  }

  queue.push(startId);

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || visited.has(currentId)) {
      continue;
    }
    visited.add(currentId);

    if (currentId === candidateAncestorId) {
      return true;
    }

    const currentParents = parentsMap.get(currentId);
    if (!currentParents) {
      continue;
    }

    for (const parentId of currentParents) {
      if (!visited.has(parentId)) {
        queue.push(parentId);
      }
    }
  }

  return false;
};

export const willCreateCycle = (
  snapshot: FamilyTreeSnapshot,
  pending: PendingRelationship
) => {
  const { sourceId, targetId, kind } = pending;

  if (sourceId === targetId) {
    return true;
  }

  if (kind !== 'parent' && kind !== 'child') {
    return false;
  }

  const parentsMap = collectParents(snapshot);

  const parentId = kind === 'parent' ? sourceId : targetId;
  const childId = kind === 'parent' ? targetId : sourceId;

  if (parentId === childId) {
    return true;
  }

  // If the prospective child is already an ancestor of the prospective parent, adding this edge creates a loop.
  const createsCycle = hasAncestor(parentsMap, parentId, childId);

  return createsCycle;
};

export const getKinshipBetween = (
  snapshot: FamilyTreeSnapshot,
  sourceId: PersonId,
  targetId: PersonId
): KinshipInfo | undefined => {
  if (!snapshot.people[sourceId] || !snapshot.people[targetId]) {
    return undefined;
  }

  const kinships = computeKinshipMap(snapshot, sourceId);
  return kinships[targetId];
};


