import type { DictEntry } from '../types';
import { dictionaryMap } from '../data/dictionary';

const IRREGULAR: Record<string, string> = {
  rebuilt: 'rebuild',
  built: 'build',
  sold: 'sell',
  known: 'know',
  drew: 'draw',
  drawn: 'draw',
  held: 'hold',
  left: 'leave',
  made: 'make',
  took: 'take',
  taken: 'take',
  gave: 'give',
  given: 'give',
  found: 'find',
  paid: 'pay',
  said: 'say',
  saw: 'see',
  seen: 'see',
  wrote: 'write',
  written: 'write',
  began: 'begin',
  begun: 'begin',
  brought: 'bring',
  thought: 'think',
  taught: 'teach',
  lost: 'lose',
  kept: 'keep',
  felt: 'feel',
  told: 'tell',
  stood: 'stand',
  understood: 'understand',
  won: 'win',
  ran: 'run',
  came: 'come',
  went: 'go',
  gone: 'go',
  did: 'do',
  done: 'do',
  was: 'be',
  were: 'be',
  is: 'be',
  are: 'be',
  am: 'be',
  has: 'have',
  have: 'have',
  had: 'have',
  lives: 'life',
  leaves: 'leave',
  does: 'do',
  been: 'be',
};

/** 去掉首尾标点，统一小写；保留单词内部连字符与撇号 */
export function normalizeTerm(raw: string): string {
  return raw
    .replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '')
    .replace(/[’']s$/i, '')
    .toLowerCase()
    .trim();
}

export function normalizeSentence(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function suffixCandidates(word: string): string[] {
  const out = [word];
  const push = (value: string) => {
    if (value.length >= 2 && !out.includes(value)) out.push(value);
  };
  if (word.endsWith('ies')) push(word.slice(0, -3) + 'y');
  if (word.endsWith('ied')) push(word.slice(0, -3) + 'y');
  if (word.endsWith('es')) push(word.slice(0, -2));
  if (word.endsWith('s')) push(word.slice(0, -1));
  if (word.endsWith('ed')) {
    push(word.slice(0, -2));
    push(word.slice(0, -1));
    if (word.endsWith('ied')) push(word.slice(0, -3) + 'y');
    const stem = word.slice(0, -2);
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (word.endsWith('ing')) {
    push(word.slice(0, -3));
    push(word.slice(0, -3) + 'e');
    const stem = word.slice(0, -3);
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1));
    }
  }
  if (word.endsWith('est')) {
    push(word.slice(0, -3));
    push(word.slice(0, -3) + 'e');
  }
  if (word.endsWith('er')) {
    push(word.slice(0, -2));
    push(word.slice(0, -2) + 'e');
  }
  if (word.endsWith('ly')) push(word.slice(0, -2));
  if (word.endsWith('ily')) push(word.slice(0, -3) + 'y');
  return out;
}

export function lemmaOf(raw: string): string {
  const word = normalizeTerm(raw);
  if (IRREGULAR[word]) return IRREGULAR[word];
  for (const candidate of suffixCandidates(word)) {
    if (dictionaryMap.has(candidate)) return candidate;
  }
  return word;
}

export interface LookupResult {
  query: string;
  lemma: string;
  entry: DictEntry | null;
  phrase: boolean;
}

export function lookup(raw: string): LookupResult {
  const query = normalizeTerm(raw);
  const direct = dictionaryMap.get(query) ?? null;
  if (direct) {
    return { query, lemma: direct.word, entry: direct, phrase: query.includes(' ') };
  }
  const lemma = lemmaOf(query);
  const entry = dictionaryMap.get(lemma) ?? null;
  return { query, lemma, entry, phrase: query.includes(' ') };
}

export function splitSentences(text: string): string[] {
  return text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-Z"“])/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

export function requestSentence(text: string, index: number): { sentence: string; offset: number } {
  const sentences = splitSentences(text);
  let cursor = 0;
  for (const sentence of sentences) {
    const start = text.indexOf(sentence, cursor);
    if (index >= start && index <= start + sentence.length) {
      return { sentence, offset: start };
    }
    cursor = start + sentence.length;
  }
  return { sentence: text, offset: 0 };
}

export function wordsOf(text: string): string[] {
  return text.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
}
