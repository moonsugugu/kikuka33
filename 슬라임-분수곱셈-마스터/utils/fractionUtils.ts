
import type { FractionObject, Problem } from '../types';

// --- Core Math Functions ---

const gcd = (a: number, b: number): number => {
  return b === 0 ? a : gcd(b, a % b);
};

export const randomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// --- Fraction Conversion and Manipulation ---

export const toImproper = (f: FractionObject): { numerator: number; denominator: number } => {
  return {
    numerator: f.whole * f.denominator + f.numerator,
    denominator: f.denominator,
  };
};

export const toMixed = (f: { numerator: number; denominator: number }): FractionObject => {
  const whole = Math.floor(f.numerator / f.denominator);
  const numerator = f.numerator % f.denominator;
  return { whole, numerator, denominator: f.denominator };
};

export const simplify = (f: FractionObject): FractionObject => {
  const improper = toImproper(f);
  const commonDivisor = gcd(improper.numerator, improper.denominator);
  const simplifiedImproper = {
    numerator: improper.numerator / commonDivisor,
    denominator: improper.denominator / commonDivisor,
  };
  return toMixed(simplifiedImproper);
};

export const multiply = (f1: FractionObject, f2: FractionObject): FractionObject => {
  const imp1 = toImproper(f1);
  const imp2 = toImproper(f2);
  const result = {
    numerator: imp1.numerator * imp2.numerator,
    denominator: imp1.denominator * imp2.denominator,
  };
  return simplify(toMixed(result));
};

export const areEqual = (f1: FractionObject, f2: FractionObject): boolean => {
  const imp1 = toImproper(f1);
  const imp2 = toImproper(f2);
  return imp1.numerator * imp2.denominator === imp2.numerator * imp1.denominator;
};


export const formatFraction = (f: FractionObject, simplifyResult: boolean = false): string => {
    const fracToFormat = simplifyResult ? simplify(f) : f;

    if (fracToFormat.numerator === 0) {
        return fracToFormat.whole > 0 ? `${fracToFormat.whole}` : '0';
    }
    if (fracToFormat.whole === 0) {
        return `${fracToFormat.numerator}/${fracToFormat.denominator}`;
    }
    return `${fracToFormat.whole} ${fracToFormat.numerator}/${fracToFormat.denominator}`;
};

export const isSimplifiedForm = (f: FractionObject): boolean => {
    // 분자가 0이면 (자연수), 약분된 것으로 간주합니다.
    if (f.numerator === 0) {
        return true;
    }
    // 대분수의 분수 부분이 가분수 형태이면 약분이 필요합니다.
    if (f.numerator >= f.denominator) {
        return false;
    }
    // 분자와 분모의 최대공약수가 1이 아니면 약분이 필요합니다.
    return gcd(f.numerator, f.denominator) === 1;
};


// --- Problem Generation ---

export const generateStage1Problem = (): Omit<Problem, 'stage' | 'monsterHp' | 'monsterType'> => { // Natural number × Fraction (no simplification, no mixed number result)
  let natural, num, den;
  do {
    den = randomInt(3, 9);
    natural = randomInt(2, 5);
  } while (gcd(natural, den) !== 1 || Math.floor((den - 1) / natural) < 1);
  
  const maxNum = Math.floor((den - 1) / natural);
  num = randomInt(1, maxNum);
  
  const f1: FractionObject = { whole: natural, numerator: 0, denominator: 1 };
  const f2: FractionObject = { whole: 0, numerator: num, denominator: den };
  const solution = multiply(f1, f2);

  const steps = [
    `자연수 ${natural}을 분수 ${num}/${den}의 분자에 곱합니다.`,
    `${natural} × ${num} = ${natural * num}`,
    `결과는 ${natural * num}/${den} 입니다.`,
    `이 분수는 약분되지 않고, 가분수가 아니므로 이것이 최종 답입니다.`
  ];

  return { id: crypto.randomUUID(), operands: [f1, f2], operator: '×', solution, solutionSteps: steps };
};

export const generateStage2Problem = (): Omit<Problem, 'stage' | 'monsterHp' | 'monsterType'> => { // Natural number × Fraction (with simplification)
  let natural, num, den;
  let commonFactor = randomInt(2, 4);
  do {
    natural = commonFactor * randomInt(2, 5);
    den = commonFactor * randomInt(2, 5);
  } while (gcd(natural, den) <= 1 || natural === den);
  num = randomInt(1, den - 1);
  while(gcd(num, den) !== 1) {
    num = randomInt(1, den - 1);
  }
  
  const f1: FractionObject = { whole: natural, numerator: 0, denominator: 1 };
  const f2: FractionObject = { whole: 0, numerator: num, denominator: den };
  const solution = multiply(f1, f2);
  const unsimplifiedNum = f1.whole * f2.numerator;
  const unsimplifiedDen = den;
  const commonDivisor = gcd(unsimplifiedNum, unsimplifiedDen);

  const steps = [
    `자연수 ${natural}을 분수 ${num}/${den}의 분자에 곱합니다.`,
    `결과는 ${unsimplifiedNum}/${unsimplifiedDen} 입니다.`,
    `분자와 분모의 최대공약수인 ${commonDivisor}로 약분합니다.`,
    `${unsimplifiedNum} ÷ ${commonDivisor} = ${unsimplifiedNum/commonDivisor}`,
    `${unsimplifiedDen} ÷ ${commonDivisor} = ${unsimplifiedDen/commonDivisor}`,
    `약분한 결과를 확인하여 최종 답을 구합니다.`
  ];
  
  return { id: crypto.randomUUID(), operands: [f1, f2], operator: '×', solution, solutionSteps: steps };
};

export const generateStage3Problem = (): Omit<Problem, 'stage' | 'monsterHp' | 'monsterType'> => { // Mixed number multiplication
  const f1_whole = randomInt(1, 3);
  const f1_den = randomInt(2, 5);
  const f1_num = randomInt(1, f1_den - 1);
  const f1: FractionObject = { whole: f1_whole, numerator: f1_num, denominator: f1_den };
  
  const isMixedTimesMixed = Math.random() > 0.5;
  let f2: FractionObject;

  if(isMixedTimesMixed){
    const f2_whole = randomInt(1, 3);
    const f2_den = randomInt(2, 5);
    const f2_num = randomInt(1, f2_den - 1);
    f2 = { whole: f2_whole, numerator: f2_num, denominator: f2_den };
  } else {
    const f2_den = randomInt(2, 7);
    const f2_num = randomInt(1, f2_den - 1);
    f2 = { whole: 0, numerator: f2_num, denominator: f2_den };
  }

  const solution = multiply(f1, f2);
  const imp1 = toImproper(f1);
  const imp2 = toImproper(f2);
  const resultNum = imp1.numerator * imp2.numerator;
  const resultDen = imp1.denominator * imp2.denominator;

  const steps = [
    `먼저 대분수를 가분수로 바꿉니다.`,
    `${formatFraction(f1)} = ${imp1.numerator}/${imp1.denominator}`,
    isMixedTimesMixed ? `${formatFraction(f2)} = ${imp2.numerator}/${imp2.denominator}` : `곱하는 분수는 ${imp2.numerator}/${imp2.denominator} 입니다.`,
    `분자는 분자끼리, 분모는 분모끼리 곱합니다.`,
    `(${imp1.numerator} × ${imp2.numerator}) / (${imp1.denominator} × ${imp2.denominator}) = ${resultNum}/${resultDen}`,
    `결과를 약분하고 필요하다면 대분수로 바꾸어 답을 구합니다.`
  ];

  return { id: crypto.randomUUID(), operands: [f1, f2], operator: '×', solution, solutionSteps: steps };
};