import { describe, expect, it } from 'vitest';
import { computeKinshipMap, willCreateCycle } from './relations';
import type { FamilyTreeSnapshot, PersonId, PersonRecord, RelationshipEdge } from '@/types';

const createPerson = (id: PersonId, name: string): PersonRecord => ({
  id,
  preferredName: name,
  gender: 'unspecified',
  lifeEvents: {},
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

const buildSnapshot = (
  people: PersonRecord[],
  relationships: Omit<RelationshipEdge, 'id'>[]
): FamilyTreeSnapshot => ({
  people: Object.fromEntries(people.map((person) => [person.id, person])),
  relationships: relationships.map((edge, index) => ({
    ...edge,
    id: `rel-${index}`,
  })),
  focusPersonId: people[0]?.id ?? null,
  version: 1,
});

describe('relations utilities', () => {
  it('computes kinship labels for direct family', () => {
    const focus = createPerson('a', 'Focus');
    const parent = createPerson('b', 'Parent');
    const grandparent = createPerson('c', 'Grandparent');
    const sibling = createPerson('d', 'Sibling');
    const niece = createPerson('e', 'Niece');
    const spouse = createPerson('s', 'Spouse');
    const parentInLaw = createPerson('p', 'Parent-in-law');
    const disconnected = createPerson('z', 'Disconnected');

    const snapshot = buildSnapshot(
      [focus, parent, grandparent, sibling, niece, spouse, parentInLaw, disconnected],
      [
        { sourceId: parent.id, targetId: focus.id, kind: 'parent' },
        { sourceId: grandparent.id, targetId: parent.id, kind: 'parent' },
        { sourceId: parent.id, targetId: sibling.id, kind: 'parent' },
        { sourceId: sibling.id, targetId: niece.id, kind: 'parent' },
        { sourceId: focus.id, targetId: spouse.id, kind: 'spouse' },
        { sourceId: parentInLaw.id, targetId: spouse.id, kind: 'parent' },
      ]
    );

    const kinshipMap = computeKinshipMap(snapshot, focus.id);

    expect(kinshipMap[focus.id]?.formattedRelation).toBe('Self');
    expect(kinshipMap[parent.id]?.formattedRelation).toBe('Parent');
    expect(kinshipMap[grandparent.id]?.formattedRelation).toBe('Grandparent');
    expect(kinshipMap[sibling.id]?.formattedRelation).toBe('Sibling');
    expect(kinshipMap[niece.id]?.formattedRelation).toBe('Niece/Nephew');
    expect(kinshipMap[spouse.id]?.formattedRelation).toBe('Spouse');
    expect(kinshipMap[parentInLaw.id]?.formattedRelation).toBe('Parent in-law');
    expect(kinshipMap[disconnected.id]?.formattedRelation).toBe('Unrelated');

    expect(kinshipMap[parent.id]?.isBloodRelative).toBe(true);
    expect(kinshipMap[spouse.id]?.isBloodRelative).toBe(false);
    expect(kinshipMap[parentInLaw.id]?.isBloodRelative).toBe(false);
  });

  it('qualifies adoptive and step relationships', () => {
    const focus = createPerson('a', 'Focus');
    const adoptiveParent = createPerson('ap', 'Adoptive Parent');
    const stepSibling = createPerson('ss', 'Step Sibling');

    const snapshot = buildSnapshot(
      [focus, adoptiveParent, stepSibling],
      [
        { sourceId: adoptiveParent.id, targetId: focus.id, kind: 'parent', nature: 'adoptive' },
        { sourceId: adoptiveParent.id, targetId: stepSibling.id, kind: 'parent', nature: 'step' },
      ]
    );

    const kinshipMap = computeKinshipMap(snapshot, focus.id);

    expect(kinshipMap[adoptiveParent.id]?.formattedRelation).toBe('Adoptive Parent');
    expect(kinshipMap[stepSibling.id]?.formattedRelation).toBe('Step Sibling');
    expect(kinshipMap[stepSibling.id]?.isBloodRelative).toBe(false);
  });

  it('detects ancestry cycles when linking parent/child', () => {
    const focus = createPerson('a', 'Focus');
    const parent = createPerson('b', 'Parent');
    const grandparent = createPerson('c', 'Grandparent');

    const snapshot = buildSnapshot(
      [focus, parent, grandparent],
      [
        { sourceId: parent.id, targetId: focus.id, kind: 'parent' },
        { sourceId: grandparent.id, targetId: parent.id, kind: 'parent' },
      ]
    );

    // Attempting to make focus a parent of their grandparent would create a cycle.
    expect(
      willCreateCycle(snapshot, { sourceId: focus.id, targetId: grandparent.id, kind: 'parent' })
    ).toBe(true);

    // Adding a new ancestor is allowed.
    expect(
      willCreateCycle(snapshot, {
        sourceId: createPerson('x', 'Great Grandparent').id,
        targetId: grandparent.id,
        kind: 'parent',
      })
    ).toBe(false);
  });
});


