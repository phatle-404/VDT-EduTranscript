import { EvaluationType, RemarkResult } from '@prisma/client';
import {
  MIDTERM_WEIGHT,
  FINAL_WEIGHT,
  REMARK_PASS_RATIO,
} from '../constants/gradebook.constants';

export function hasAllScores(
  frequentScores: (number | null)[],
  midterm: number | null,
  final: number | null,
  frequentScoreCount: number,
): boolean {
  if (midterm === null || final === null) return false;
  if (frequentScores.length < frequentScoreCount) return false;
  return frequentScores.every((s) => s !== null);
}

export function calculateAverageScore(
  frequentScores: (number | null)[],
  midterm: number | null,
  final: number | null,
  frequentScoreCount: number,
): number | null {
  if (!hasAllScores(frequentScores, midterm, final, frequentScoreCount))
    return null;

  let total = 0;
  let count = 0;

  for (const s of frequentScores as number[]) {
    total += s;
    count++;
  }
  if (midterm !== null) {
    total += midterm * MIDTERM_WEIGHT;
    count += MIDTERM_WEIGHT;
  }
  if (final !== null) {
    total += final * FINAL_WEIGHT;
    count += FINAL_WEIGHT;
  }

  return count > 0 ? Math.round((total / count) * 10) / 10 : null;
}

export function calculateRemarkResult(
  frequentScores: (number | null)[],
  midterm: number | null,
  final: number | null,
): RemarkResult | null {
  if (final === null) return null;

  if (final === 0.0) return RemarkResult.FAIL;

  const countTX = frequentScores.filter((s) => s !== null).length;
  const countTXGK = countTX + (midterm !== null ? 1 : 0);

  if (countTXGK === 0) return RemarkResult.PASS;

  const countPass =
    frequentScores.filter((s) => s === 1.0).length + (midterm === 1.0 ? 1 : 0);

  return countPass / countTXGK >= REMARK_PASS_RATIO
    ? RemarkResult.PASS
    : RemarkResult.FAIL;
}

export function computeScoreEvaluation(
  evaluationType: EvaluationType,
  frequentScores: (number | null)[],
  midterm: number | null,
  final: number | null,
  frequentScoreCount?: number,
) {
  if (evaluationType === EvaluationType.SCORE) {
    return {
      averageScore: calculateAverageScore(
        frequentScores,
        midterm,
        final,
        frequentScoreCount ?? frequentScores.length,
      ),
      remarkResult: null,
    };
  }
  return {
    averageScore: null,
    remarkResult: calculateRemarkResult(frequentScores, midterm, final),
  };
}
