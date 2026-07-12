export type NodeState =
  | "available"
  | "selected"
  | "explore"
  | "conditional"
  | "review"
  | "blocked"
  | "unknown";

export type RelationKind = "explore" | "conditional" | "conflict";
export type EvidenceStrength = "synthetic" | "curator-reviewed";

export interface LocalizedText {
  en: string;
  zh: string;
}

export interface KnowledgeNode {
  id: string;
  label: LocalizedText;
  category: LocalizedText;
  description: LocalizedText;
  roles: string[];
  intents: LocalizedText[];
  evidenceIds: string[];
  synthetic: boolean;
}

export interface RelationRule {
  id: string;
  left: string;
  right: string;
  kind: RelationKind;
  strength: EvidenceStrength;
  hardBlock: boolean;
  reason: LocalizedText;
  action: LocalizedText;
  conditions: LocalizedText[];
  evidenceIds: string[];
  ruleVersion: string;
  lastReviewed: string;
}

export interface EffectRule {
  id: string;
  requires: string[];
  title: LocalizedText;
  explanation: LocalizedText;
  evidenceIds: string[];
  strength: EvidenceStrength;
}

export interface EvidenceRecord {
  id: string;
  title: string;
  organization: string;
  uri: string;
  license: string;
  evidenceCode: string;
  note: LocalizedText;
}

export interface KnowledgeCatalog {
  schemaVersion: number;
  release: string;
  dataMode: "synthetic-educational";
  nodes: KnowledgeNode[];
  relations: RelationRule[];
  effects: EffectRule[];
  evidence: EvidenceRecord[];
}

export interface RelationExplanation {
  relationId: string;
  selectedNodeId: string;
  candidateNodeId: string;
  kind: RelationKind | "unknown";
  reason: LocalizedText;
  action: LocalizedText;
  conditions: LocalizedText[];
  evidenceIds: string[];
  hardBlock: boolean;
  strength: EvidenceStrength;
  ruleVersion: string;
  lastReviewed: string;
}

export interface ClassifiedNode {
  node: KnowledgeNode;
  state: NodeState;
  explanations: RelationExplanation[];
}

export interface SelectionAttempt {
  accepted: boolean;
  selectedIds: string[];
  state: NodeState;
  explanations: RelationExplanation[];
  requiresReview: boolean;
}

export interface UnknownPair {
  left: string;
  right: string;
}

export interface InsightReport {
  selectedNodes: KnowledgeNode[];
  functionalRoles: string[];
  matchedEffects: EffectRule[];
  conflicts: RelationRule[];
  conditions: RelationRule[];
  unknownPairs: UnknownPair[];
  nextChecks: LocalizedText[];
  evidenceIds: string[];
  conclusionAllowed: false;
}

export interface NodePosition {
  x: number;
  y: number;
}
