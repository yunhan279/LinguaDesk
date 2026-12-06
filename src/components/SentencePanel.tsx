import { useMemo } from 'react';
import { analyzeSentence } from '../lib/sentence';

interface SentencePanelProps {
  sentence: string;
  onClose: () => void;
}

export function SentencePanel({ sentence, onClose }: SentencePanelProps) {
  const analysis = useMemo(() => analyzeSentence(sentence), [sentence]);

  return (
    <div
      className="popup sentence-panel"
      style={{ right: 20, bottom: 20, left: 'auto', top: 'auto', width: 420 }}
      role="dialog"
      aria-label="长难句解析"
    >
      <div className="popup-head">
        <div>
          <div className="eyebrow">SENTENCE LAB</div>
          <div className="popup-word" style={{ fontSize: 20 }}>
            长难句拆解
          </div>
        </div>
        <button className="popup-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>

      <div className="sentence-card">
        <h4>原句</h4>
        <div style={{ fontFamily: 'var(--font-read)', fontSize: 13, lineHeight: 1.7 }}>{analysis.sentence}</div>

        <h4 style={{ marginTop: 10 }}>主句骨架</h4>
        <div className="sentence-main">{analysis.mainClause || '（本句以从句开头）'}</div>

        {analysis.clauses.length > 0 && (
          <>
            <h4>从句 / 修饰成分</h4>
            {analysis.clauses.map((clause, index) => (
              <div className="clause" key={`${clause.text}-${index}`}>
                <div className="clause-type">{clause.type}</div>
                <div>{clause.text}</div>
                <div className="sentence-tip">{clause.note}</div>
              </div>
            ))}
          </>
        )}

        <div className="sentence-tip">{analysis.tip}</div>
        <div className="sentence-tip">
          说明：此处使用本地规则引擎拆句（引导词 + 位置启发式），用于快速定位主干，不替代人工精读。
        </div>
      </div>
    </div>
  );
}
