
export interface CharacterStats {
  health: number;
  strength: number;
  agility: number;
  perception: number;
  luck: number;
}

export interface CharacterProfile {
  id: string;
  name: string;
  stats: CharacterStats;
}

export type Team = 'ally' | 'enemy';

export interface Combatant extends CharacterProfile {
  uniqueId: string;
  displayName: string;
  team: Team;
  currentHealth: number;
  isInfected: boolean;
}

export enum ActionType {
  ATTACK = '공격',
  DEFEND = '방어',
  OBSERVE = '관찰',
  ESCAPE = '도주',
  ITEM = '아이템 사용',
  NONE = '선택 안함',
}

export type DefendStat = 'strength' | 'agility';

export interface SecondaryAction {
  type: ActionType;
  targetId?: string;
  defendStat?: DefendStat;
}

export interface Action {
  combatantId: string;
  type: ActionType;
  targetId?: string;
  defendStat?: DefendStat;
  secondaryAction?: SecondaryAction;
  observationResult?: 'success' | 'failure';
}

export interface TurnResult {
  log: string[];
  healthChanges: Record<string, number>;
}