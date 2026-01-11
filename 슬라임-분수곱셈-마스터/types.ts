export interface FractionObject {
  whole: number;
  numerator: number;
  denominator: number;
}

export interface Problem {
  id: string;
  operands: [FractionObject, FractionObject];
  operator: '×';
  solution: FractionObject;
  solutionSteps: string[];
  stage: number;
  monsterType: number;
  monsterHp: number;
}

export interface UserAnswer {
  whole: string;
  numerator: string;
  denominator: string;
}

export interface PlayerState {
    level: number;
    xp: number;
    xpToNextLevel: number;
    hp: number;
    maxHp: number;
}