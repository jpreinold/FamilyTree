import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { subscribeWithSelector } from 'zustand/middleware';
import type {
  FamilyTreeSnapshot,
  PersonDraft,
  PersonId,
  PersonRecord,
  RelationshipEdge,
  RelationshipKind,
} from '@/types';
import {
  createLocalStorageAdapter,
  FAMILY_TREE_STORAGE_KEY,
  type StorageListener,
} from '@/storage/localStorageAdapter';
import { willCreateCycle } from './relations';

export interface FamilyTreeState {
  snapshot: FamilyTreeSnapshot;
  history: FamilyTreeSnapshot[];
  future: FamilyTreeSnapshot[];
}

export interface FamilyTreeActions {
  addPerson: (draft: PersonDraft) => PersonId;
  updatePerson: (id: PersonId, updates: Partial<PersonRecord>) => void;
  removePerson: (id: PersonId) => void;
  linkRelationship: (
    sourceId: PersonId,
    targetId: PersonId,
    kind: RelationshipKind,
    options?: Pick<RelationshipEdge, 'nature' | 'metadata'>
  ) => string | null;
  unlinkRelationship: (relationshipId: string) => void;
  setFocusPerson: (id: PersonId | null) => void;
  reset: (snapshot?: FamilyTreeSnapshot) => void;
  undo: () => void;
  redo: () => void;
  loadSnapshot: (snapshot: FamilyTreeSnapshot) => void;
}

export type FamilyTreeStore = FamilyTreeState & FamilyTreeActions;

const HISTORY_LIMIT = 50;

const isBrowser = typeof window !== 'undefined';

const storageAdapter = createLocalStorageAdapter<FamilyTreeSnapshot>(FAMILY_TREE_STORAGE_KEY);

const createEmptySnapshot = (): FamilyTreeSnapshot => ({
  people: {},
  relationships: [],
  focusPersonId: null,
  version: 1,
});

type SnapshotLike = Partial<FamilyTreeSnapshot> | null | undefined;

const ensureSnapshotShape = (snapshot: SnapshotLike): FamilyTreeSnapshot => {
  if (!snapshot || typeof snapshot !== 'object') {
    return createEmptySnapshot();
  }

  const people =
    snapshot.people && typeof snapshot.people === 'object'
      ? (snapshot.people as Record<PersonId, PersonRecord>)
      : {};

  const relationships = Array.isArray(snapshot.relationships)
    ? (snapshot.relationships as RelationshipEdge[])
    : [];

  let focusPersonId: PersonId | null = null;
  if (snapshot.focusPersonId && typeof snapshot.focusPersonId === 'string') {
    focusPersonId =
      snapshot.focusPersonId in people ? (snapshot.focusPersonId as PersonId) : null;
  }

  const version = typeof snapshot.version === 'number' ? snapshot.version : 1;

  return {
    people,
    relationships,
    focusPersonId,
    version,
  };
};

const cloneSnapshot = (snapshot: SnapshotLike): FamilyTreeSnapshot => {
  const safeSnapshot = ensureSnapshotShape(snapshot);

  return {
    people: Object.fromEntries(
      Object.entries(safeSnapshot.people).map(([id, person]) => [
        id,
        {
          ...person,
          givenNames: person.givenNames ? [...person.givenNames] : undefined,
          lifeEvents: { ...person.lifeEvents },
        },
      ])
    ) as Record<PersonId, PersonRecord>,
    relationships: safeSnapshot.relationships.map((edge) => ({ ...edge })),
    focusPersonId: safeSnapshot.focusPersonId,
    version: safeSnapshot.version,
  };
};

const createPersonRecord = (draft: PersonDraft, id: PersonId): PersonRecord => {
  const timestamp = Date.now();
  return {
    id,
    preferredName: draft.preferredName.trim(),
    givenNames: draft.givenNames?.map((name) => name.trim()).filter(Boolean),
    gender: draft.gender ?? 'unspecified',
    lifeEvents: {
      birth: draft.lifeEvents?.birth,
      death: draft.lifeEvents?.death,
    },
    notes: draft.notes,
    avatarUrl: draft.avatarUrl,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
};

const createId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `id_${Math.random().toString(36).slice(2, 11)}`;
};

const pushHistory = (state: FamilyTreeState) => {
  state.history.push(cloneSnapshot(state.snapshot));
  if (state.history.length > HISTORY_LIMIT) {
    state.history.shift();
  }
  state.future = [];
};

const persistedSnapshot = cloneSnapshot(storageAdapter.load());

export const useFamilyTreeStore = create<FamilyTreeStore>()(
  subscribeWithSelector(
    immer((set, get) => ({
    snapshot: persistedSnapshot,
    history: [],
    future: [],
    addPerson: (draft) => {
      const state = get();
      const id = draft.id ?? createId();
      if (state.snapshot.people[id]) {
        return id;
      }

      set((store) => {
        pushHistory(store);

        store.snapshot.people[id] = createPersonRecord(draft, id);
        store.snapshot.version += 1;

        if (!store.snapshot.focusPersonId) {
          store.snapshot.focusPersonId = id;
        }
      });

      return id;
    },
    updatePerson: (id, updates) => {
      set((store) => {
        const person = store.snapshot.people[id];
        if (!person) {
          return;
        }
        pushHistory(store);

        Object.assign(person, updates, {
          preferredName: updates.preferredName?.trim() ?? person.preferredName,
          updatedAt: Date.now(),
        });

        if (updates.lifeEvents) {
          person.lifeEvents = {
            ...person.lifeEvents,
            ...updates.lifeEvents,
          };
        }

        if (updates.givenNames) {
          person.givenNames = updates.givenNames.map((name) => name.trim()).filter(Boolean);
        }

        store.snapshot.version += 1;
      });
    },
    removePerson: (id) => {
      set((store) => {
        if (!store.snapshot.people[id]) {
          return;
        }

        pushHistory(store);

        delete store.snapshot.people[id];
        store.snapshot.relationships = store.snapshot.relationships.filter(
          (relation) => relation.sourceId !== id && relation.targetId !== id
        );

        if (store.snapshot.focusPersonId === id) {
          const remainingIds = Object.keys(store.snapshot.people);
          store.snapshot.focusPersonId = remainingIds.length ? remainingIds[0] : null;
        }

        store.snapshot.version += 1;
      });
    },
    linkRelationship: (sourceId, targetId, kind, options) => {
      const { snapshot } = get();
      if (!snapshot.people[sourceId] || !snapshot.people[targetId]) {
        return null;
      }

      if (willCreateCycle(snapshot, { sourceId, targetId, kind })) {
        return null;
      }

      const alreadyLinked = snapshot.relationships.some(
        (edge) =>
          edge.sourceId === sourceId && edge.targetId === targetId && edge.kind === kind
      );

      if (alreadyLinked) {
        return null;
      }

      const relationshipId = createId();

      set((store) => {
        pushHistory(store);
        store.snapshot.relationships.push({
          id: relationshipId,
          sourceId,
          targetId,
          kind,
          nature: options?.nature,
          metadata: options?.metadata,
        });
        store.snapshot.version += 1;
      });

      return relationshipId;
    },
    unlinkRelationship: (relationshipId) => {
      set((store) => {
        const index = store.snapshot.relationships.findIndex(
          (edge) => edge.id === relationshipId
        );
        if (index === -1) {
          return;
        }

        pushHistory(store);
        store.snapshot.relationships.splice(index, 1);
        store.snapshot.version += 1;
      });
    },
    setFocusPerson: (id) => {
      set((store) => {
        if (id && !store.snapshot.people[id]) {
          return;
        }

        store.snapshot.focusPersonId = id;
      });
    },
    reset: (snapshot) => {
      set((store) => {
        store.history = [];
        store.future = [];
        store.snapshot = snapshot ? cloneSnapshot(snapshot) : createEmptySnapshot();
      });
    },
    undo: () => {
      set((store) => {
        if (!store.history.length) {
          return;
        }

        const lastSnapshot = store.history.pop();
        if (!lastSnapshot) {
          return;
        }

        store.future.unshift(cloneSnapshot(store.snapshot));
        store.snapshot = cloneSnapshot(lastSnapshot);
      });
    },
    redo: () => {
      set((store) => {
        if (!store.future.length) {
          return;
        }

        const [nextSnapshot, ...rest] = store.future;
        store.future = rest;
        store.history.push(cloneSnapshot(store.snapshot));
        store.snapshot = cloneSnapshot(nextSnapshot);
      });
    },
    loadSnapshot: (snapshot) => {
      set((store) => {
        store.history = [];
        store.future = [];
        store.snapshot = cloneSnapshot(snapshot);
      });
    },
    }))
  )
);

const persistSnapshot: StorageListener<FamilyTreeSnapshot> = (snapshot) => {
  if (!snapshot) {
    storageAdapter.clear();
    return;
  }
  storageAdapter.save(cloneSnapshot(snapshot));
};

useFamilyTreeStore.subscribe(
  (state) => state.snapshot,
  (snapshot: FamilyTreeSnapshot) => {
    persistSnapshot(snapshot);
  },
  {
    fireImmediately: true,
  }
);

if (isBrowser) {
  storageAdapter.subscribe((snapshot) => {
    if (!snapshot) {
      return;
    }

    const current = useFamilyTreeStore.getState().snapshot;
    if (current.version >= snapshot.version) {
      return;
    }

    useFamilyTreeStore.setState((state) => ({
      ...state,
      snapshot: cloneSnapshot(snapshot),
      history: [],
      future: [],
    }));
  });
}

