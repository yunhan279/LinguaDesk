import type { Article, DifficultyLevel, DifficultyReport } from '../types';
import { wordsOf } from './text';

const CLAUSE_CONNECTORS = [
  'which', 'who', 'whom', 'whose', 'that', 'where', 'when', 'while',
  'although', 'though', 'because', 'since', 'if', 'unless', 'after',
  'before', 'as', 'whereas', 'whether',
];

export function analyzeDifficulty(article: Article): DifficultyReport {
  const paragraphs = article.content.split(/\n{2,}/);
  const sentences = paragraphs
    .flatMap((p) => p.split(/(?<=[.!?])\s+/))
    .map((s) => s.trim())
    .filter(Boolean);
  const words = wordsOf(article.content);
  const wordCount = words.length;
  const avgSentenceLength = wordCount / Math.max(sentences.length, 1);
  const longWords = words.filter((w) => w.length >= 8).length;
  const longWordRatio = longWords / Math.max(wordCount, 1);
  const avgWordLength = words.reduce((sum, w) => sum + w.length, 0) / Math.max(wordCount, 1);
  const connectorCount = sentences.reduce((sum, sentence) => {
    const lower = sentence.toLowerCase();
    return sum + CLAUSE_CONNECTORS.filter((c) => new RegExp(`\\b${c}\\b`).test(lower)).length;
  }, 0);
  const clauseDensity = connectorCount / Math.max(sentences.length, 1);

  const norm = (value: number, min: number, max: number) =>
    Math.min(1, Math.max(0, (value - min) / (max - min)));

  const score =
    0.45 * norm(avgSentenceLength, 10, 25) +
    0.3 * norm(avgWordLength, 4.0, 5.4) +
    0.15 * norm(longWordRatio, 0.03, 0.2) +
    0.1 * norm(clauseDensity, 0.1, 0.8);

  let level: DifficultyLevel = 'B1';
  if (score >= 0.53) level = 'C1';
  else if (score >= 0.47) level = 'B2';

  const labelMap: Record<DifficultyLevel, string> = {
    B1: 'B1 · 中等偏易',
    B2: 'B2 · 进阶',
    C1: 'C1 · 挑战',
  };

  const reasons: string[] = [
    `平均句长 ${avgSentenceLength.toFixed(1)} 词`,
    `长难词（≥8 字母）占比 ${(longWordRatio * 100).toFixed(0)}%`,
    `平均从句引导词 ${clauseDensity.toFixed(2)} 个/句`,
  ];

  return {
    level,
    label: labelMap[level],
    score,
    wordCount,
    avgSentenceLength,
    longWordRatio,
    clauseDensity,
    reasons,
  };
}
