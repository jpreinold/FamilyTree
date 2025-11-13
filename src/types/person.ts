export type PersonId = string;

export type Gender = 'female' | 'male' | 'nonbinary' | 'unspecified';

export interface LifeEventRange {
  birth?: string;
  death?: string;
}

export type RelationshipNature =
  | 'biological'
  | 'adoptive'
  | 'step'
  | 'in-law'
  | 'guardian';

export interface PersonRecord {
  id: PersonId;
  preferredName: string;
  givenNames?: string[];
  gender: Gender;
  lifeEvents: LifeEventRange;
  notes?: string;
  avatarUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export type RelationshipKind = 'parent' | 'child' | 'spouse' | 'partner' | 'sibling';

export interface RelationshipEdge {
  id: string;
  sourceId: PersonId;
  targetId: PersonId;
  kind: RelationshipKind;
  nature?: RelationshipNature;
  metadata?: Record<string, unknown>;
}

export interface FamilyTreeSnapshot {
  people: Record<PersonId, PersonRecord>;
  relationships: RelationshipEdge[];
  focusPersonId: PersonId | null;
  version: number;
}

export interface PersonDraft
  extends Partial<Omit<PersonRecord, 'id' | 'createdAt' | 'updatedAt' | 'lifeEvents'>> {
  id?: PersonId;
  preferredName: string;
  lifeEvents?: LifeEventRange;
}

