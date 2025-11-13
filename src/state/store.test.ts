import { beforeEach, describe, expect, it } from 'vitest';
import { useFamilyTreeStore } from './store';
import { FAMILY_TREE_STORAGE_KEY } from '@/storage/localStorageAdapter';

describe('family tree store', () => {
  beforeEach(() => {
    const { reset } = useFamilyTreeStore.getState();
    reset();
    window.localStorage.removeItem(FAMILY_TREE_STORAGE_KEY);
  });

  it('adds a person and sets focus when tree is empty', () => {
    const { addPerson } = useFamilyTreeStore.getState();
    const newId = addPerson({ preferredName: 'Test Person' });
    const snapshot = useFamilyTreeStore.getState().snapshot;

    expect(snapshot.people[newId]).toBeDefined();
    expect(snapshot.focusPersonId).toBe(newId);
  });

  it('creates relationship links and supports undo/redo history', () => {
    const store = useFamilyTreeStore.getState();
    const parentId = store.addPerson({ preferredName: 'Parent' });
    const childId = store.addPerson({ preferredName: 'Child' });

    const relationshipId = store.linkRelationship(parentId, childId, 'parent');
    expect(relationshipId).toBeTruthy();

    expect(useFamilyTreeStore.getState().snapshot.relationships).toHaveLength(1);

    store.undo();
    expect(useFamilyTreeStore.getState().snapshot.relationships).toHaveLength(0);

    store.redo();
    expect(useFamilyTreeStore.getState().snapshot.relationships).toHaveLength(1);
  });

  it('persists snapshot to localStorage automatically', () => {
    const { addPerson } = useFamilyTreeStore.getState();
    addPerson({ preferredName: 'Persisted Person' });

    const stored = window.localStorage.getItem(FAMILY_TREE_STORAGE_KEY);
    expect(stored).toBeTruthy();

    const parsed = stored ? JSON.parse(stored) : null;
    expect(parsed?.people).toBeDefined();
  });
});

