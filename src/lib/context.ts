import type { ContextExplanation, DictSense } from '../types';
import { lookup } from './text';

const DETERMINERS = new Set([
  'the', 'a', 'an', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her',
  'its', 'our', 'their', 'some', 'any', 'no', 'every', 'each', 'another',
]);

const BE_VERBS = new Set(['is', 'are', 'was', 'were', 'be', 'been', 'being', 'am']);
const AUX_VERBS = new Set([
  'has', 'have', 'had', 'will', 'would', 'can', 'could', 'should', 'may', 'might',
  'must', 'do', 'does', 'did',
]);

function tokensOf(sentence: string): string[] {
  return sentence.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
}

function findPosition(word: string, sentence: string): number {
  const tokens = tokensOf(sentence);
  const target = word.toLowerCase();
  const index = tokens.findIndex((token) => token.toLowerCase() === target);
  return index >= 0 ? index : 0;
}

function pickSense(senses: DictSense[], role: string): DictSense | null {
  if (senses.length === 0) return null;
  const wants = (tag: string) => role.includes(tag);
  const match = senses.find((sense) => {
    if (wants('名词')) return sense.pos.includes('n.');
    if (wants('形容词')) return sense.pos.includes('adj.');
    if (wants('副词')) return sense.pos.includes('adv.');
    if (wants('动词')) return sense.pos.includes('v.');
    if (wants('介词')) return sense.pos.includes('prep.');
    if (wants('连词')) return sense.pos.includes('conj.');
    if (wants('代词')) return sense.pos.includes('pron.');
    return false;
  });
  return match ?? senses[0];
}

function inferRole(
  word: string,
  tokens: string[],
  index: number,
  pos: string,
): string {
  const prev = (tokens[index - 1] ?? '').toLowerCase();
  const next = (tokens[index + 1] ?? '').toLowerCase();
  const lower = word.toLowerCase();

  if (DETERMINERS.has(prev)) {
    return '名词性成分（被限定词修饰，作主语 / 宾语或介词宾语）';
  }
  if (prev === 'to' && (pos.includes('v.') || lower.endsWith('ed'))) {
    return '动词不定式中的动词（to + 动词原形）';
  }
  if (BE_VERBS.has(prev)) {
    return '表语成分（跟在 be 动词之后，说明主语性质或状态）';
  }
  if (AUX_VERBS.has(prev)) {
    return '谓语动词（与助动词共同构成时态或语态）';
  }
  if (pos.includes('adj.')) {
    return '形容词（作定语修饰名词，或作表语）';
  }
  if (pos.includes('adv.')) {
    return '副词（修饰动词、形容词或整个句子）';
  }
  if (pos.includes('conj.')) {
    return '连词（连接两个分句或并列成分）';
  }
  if (pos.includes('prep.')) {
    return '介词（引导介词短语）';
  }
  if (pos.includes('pron.')) {
    return '代词（指代上文出现过的人或事物）';
  }
  if (pos.includes('n.')) {
    return '名词（作主语、宾语或介词宾语）';
  }
  if (pos.includes('v.')) {
    return '动词（作谓语或非谓语成分）';
  }
  if (lower.endsWith('ly')) return '副词（-ly 结尾，修饰动作或状态）';
  if (lower.endsWith('ing')) return '现在分词或动名词';
  if (lower.endsWith('ed')) return '过去式或过去分词';
  return '句中实义词（词性需结合上下文判断）';
}

/**
 * 离线「语境释义」引擎：基于词性、限定词 / 助动词位置与相邻搭配做规则推断。
 * 它不是在线大模型，所有结论都可复现；README 中对此有明确声明。
 */
export function explainLocally(word: string, sentence: string): ContextExplanation {
  const result = lookup(word);
  const entry = result.entry;
  const tokens = tokensOf(sentence);
  const index = findPosition(result.lemma || word, sentence);
  const pos = entry ? entry.senses.map((s) => s.pos).join('/') : '';
  const role = inferRole(word, tokens, index, pos);
  const sense = entry ? pickSense(entry.senses, role) : null;

  const prev = tokens[index - 1] ?? '';
  const next = tokens[index + 1] ?? '';
  const collocation = [prev, word, next].filter(Boolean).join(' ');

  const note = entry
    ? `「${result.lemma}」在这里更接近「${sense?.zh ?? entry.senses[0].zh}」这一义项。离线引擎依据词性与「${collocation}」的搭配位置给出判断，建议对照整句再确认。`
    : `「${word}」暂未收录到离线词库，引擎只能依据词尾与位置推测其成分：${role}。可以在设置中开启在线 AI 解析，或先把它加入生词本。`;

  return {
    word,
    lemma: result.lemma,
    role,
    sense: sense?.zh ?? '离线词库暂未收录该词',
    collocation,
    note,
    source: 'local',
  };
}
