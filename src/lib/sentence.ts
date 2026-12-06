import type { SentenceAnalysis, SentenceClause } from '../types';

const CONNECTOR_MAP: Record<string, { type: string; zh: string }> = {
  which: { type: '定语从句（关系代词）', zh: '指代前面的名词，在从句中作主语或宾语' },
  who: { type: '定语从句（关系代词）', zh: '指代人，在从句中作主语' },
  whom: { type: '定语从句（关系代词）', zh: '指代人，在从句中作宾语' },
  whose: { type: '定语从句（关系代词）', zh: '表示所属关系' },
  that: { type: '定语从句 / 名词性从句', zh: '可指代人或物，也可引导宾语从句' },
  where: { type: '定语从句 / 地点状语从句', zh: '表示地点' },
  when: { type: '定语从句 / 时间状语从句', zh: '表示时间' },
  while: { type: '让步 / 对比状语从句', zh: '虽然；与此同时' },
  although: { type: '让步状语从句', zh: '虽然' },
  though: { type: '让步状语从句', zh: '虽然' },
  whereas: { type: '对比状语从句', zh: '然而；相比之下' },
  because: { type: '原因状语从句', zh: '因为' },
  since: { type: '原因 / 时间状语从句', zh: '既然；自从' },
  if: { type: '条件状语从句', zh: '如果' },
  unless: { type: '条件状语从句', zh: '除非' },
  whether: { type: '名词性从句', zh: '是否' },
  after: { type: '时间状语从句', zh: '在……之后' },
  before: { type: '时间状语从句', zh: '在……之前' },
  as: { type: '方式 / 原因 / 时间状语从句', zh: '正如；因为；当……时' },
};

const PATTERN = new RegExp(`\\b(${Object.keys(CONNECTOR_MAP).join('|')})\\b`, 'gi');

export function analyzeSentence(raw: string): SentenceAnalysis {
  const sentence = raw.replace(/\s+/g, ' ').trim();
  const matches = [...sentence.matchAll(PATTERN)].filter((match) => {
    // 排除 "that" 作为指示代词、"as" 位于句首等明显误判
    const index = match.index ?? 0;
    const prevChar = index > 0 ? sentence[index - 1] : ' ';
    return /[\s,;:]/.test(prevChar);
  });

  const first = matches[0];
  const mainClause = (first ? sentence.slice(0, first.index ?? 0) : sentence)
    .replace(/[,;:\s]+$/, '')
    .trim();

  if (!first) {
    return {
      sentence,
      mainClause: sentence,
      clauses: [],
      connectors: [],
      tip: '该句没有显式的从句引导词，按「主语 → 谓语 → 宾语 / 状语」的顺序直读主干即可。',
    };
  }

  const clauses: SentenceClause[] = [];
  const connectors: { word: string; type: string; zh: string }[] = [];

  matches.forEach((match, i) => {
    const word = (match[1] ?? '').toLowerCase();
    const meta = CONNECTOR_MAP[word];
    const start = match.index ?? 0;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? sentence.length : sentence.length;
    const text = sentence.slice(start, end).replace(/^[,;:\s]+|[,;:\s]+$/g, '').trim();
    if (!meta || !text) return;
    clauses.push({
      text,
      type: meta.type,
      note: `${word} 引导：${meta.zh}。先翻译从句内部，再放回主句。`,
    });
    connectors.push({ word, type: meta.type, zh: meta.zh });
  });

  return {
    sentence,
    mainClause,
    clauses,
    connectors,
    tip:
      mainClause.length > 0
        ? [
            '拆句步骤：① 找主句主语与谓语；② 逐个处理引导词所在从句；③ 按中文习惯把从句前置或后置。',
            mainClause.split(/\s+/).length > 18
              ? '主句偏长，注意其中的并列结构（and / but / or）可能连接多个谓语。'
              : '主句不算长，重点在于从句的嵌套关系。',
          ].join(' ')
        : '该句以从句开头，建议先定位主句谓语，再回填从句成分。',
  };
}
