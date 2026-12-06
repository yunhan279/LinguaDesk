import { useRef, useState } from 'react';
import type { AppState } from '../types';
import { useAppStore } from '../store/AppStore';
import { dictionarySize } from '../data/dictionary';
import { articles } from '../data/articles';
import { dayKey } from '../lib/date';
import { explainWithLlm } from '../lib/storage';
import { IconSpark } from '../components/icons';

const THEMES: { value: 'paper' | 'sepia' | 'dark'; label: string; preview: string }[] = [
  { value: 'paper', label: '纸张', preview: 'linear-gradient(135deg, #f4f2ea, #fffdf7)' },
  { value: 'sepia', label: '护眼', preview: 'linear-gradient(135deg, #eee1c9, #fbf2df)' },
  { value: 'dark', label: '深色', preview: 'linear-gradient(135deg, #121511, #1a1e1a)' },
];

export function SettingsPage() {
  const { state, updateSettings, updateAiConfig, importState, resetAll } = useAppStore();
  const { settings } = state;
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState('');

  const notify = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(''), 2400);
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `linguadesk-backup-${dayKey()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    notify('已导出 JSON 备份');
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as AppState;
      if (!Array.isArray(parsed.vocab) || typeof parsed.reading !== 'object') {
        throw new Error('文件结构不符合 LinguaDesk 备份格式');
      }
      importState(parsed);
      notify('导入成功，数据已恢复');
    } catch (error) {
      notify(error instanceof Error ? `导入失败：${error.message}` : '导入失败');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const testConnection = async () => {
    if (!settings.ai.apiKey.trim()) {
      setTestResult('请先填写 API Key');
      return;
    }
    setTesting(true);
    setTestResult('');
    try {
      const result = await explainWithLlm(
        settings.ai,
        'retention',
        'Retention is the ability to reconstruct that sentence a week later without help.',
        'Why We Forget What We Read',
      );
      setTestResult(`连接成功：${result.lemma} · ${result.sense}`);
    } catch (error) {
      setTestResult(error instanceof Error ? `连接失败：${error.message}` : '连接失败');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Settings</div>
          <h1 className="page-title">设置</h1>
          <p className="page-sub">阅读偏好、可选的在线 AI 解析与本地数据管理。</p>
        </div>
      </header>

      <div className="settings-grid">
        <section className="card settings-section">
          <h3>阅读偏好</h3>
          <p className="settings-desc">这些设置会实时应用到阅读器，并保存在本地。</p>

          <div className="field">
            <div className="field-label">
              <span>正文字号</span>
              <b>{settings.fontSize} px</b>
            </div>
            <input
              type="range"
              min={15}
              max={28}
              step={1}
              value={settings.fontSize}
              onChange={(event) => updateSettings({ fontSize: Number(event.target.value) })}
            />
          </div>

          <div className="field">
            <div className="field-label">
              <span>行间距</span>
              <b>{settings.lineHeight.toFixed(1)}</b>
            </div>
            <input
              type="range"
              min={1.5}
              max={2.4}
              step={0.1}
              value={settings.lineHeight}
              onChange={(event) => updateSettings({ lineHeight: Number(event.target.value) })}
            />
          </div>

          <div className="field">
            <div className="field-label">
              <span>阅读主题</span>
            </div>
            <div className="theme-row">
              {THEMES.map((theme) => (
                <button
                  key={theme.value}
                  className={`theme-swatch${settings.theme === theme.value ? ' active' : ''}`}
                  onClick={() => updateSettings({ theme: theme.value })}
                >
                  <i style={{ background: theme.preview }} />
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          <div className="switch-row">
            <span>阅读页显示难度评估明细</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.showDifficultyHints}
                onChange={(event) => updateSettings({ showDifficultyHints: event.target.checked })}
              />
              <span />
            </label>
          </div>

          <div className="popup-sentence" style={{ marginTop: 14 }}>
            The night sky was a shared inheritance. Sailors steered by it, farmers planted by it, and
            poets argued about it.
          </div>
        </section>

        <section className="card settings-section">
          <h3>AI 语境解析（可选）</h3>
          <p className="settings-desc">
            默认使用本地规则引擎，完全离线。若填写任意 OpenAI 兼容接口，查词时会额外请求在线大模型复核；
            接口异常时自动回退到离线引擎。Key 仅保存在本机 localStorage。
          </p>

          <div className="switch-row">
            <span>启用在线 AI 复核</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={settings.ai.enabled}
                onChange={(event) => updateAiConfig({ enabled: event.target.checked })}
              />
              <span />
            </label>
          </div>

          <div className="field" style={{ marginTop: 14 }}>
            <div className="field-label">
              <span>接口地址（Base URL）</span>
            </div>
            <input
              className="input"
              value={settings.ai.baseUrl}
              placeholder="https://api.openai.com/v1"
              onChange={(event) => updateAiConfig({ baseUrl: event.target.value })}
            />
          </div>

          <div className="field">
            <div className="field-label">
              <span>模型名称</span>
            </div>
            <input
              className="input"
              value={settings.ai.model}
              placeholder="gpt-4o-mini"
              onChange={(event) => updateAiConfig({ model: event.target.value })}
            />
          </div>

          <div className="field">
            <div className="field-label">
              <span>API Key</span>
            </div>
            <input
              className="input"
              type="password"
              value={settings.ai.apiKey}
              placeholder="sk-..."
              onChange={(event) => updateAiConfig({ apiKey: event.target.value })}
            />
          </div>

          <div className="settings-actions">
            <button className="btn" onClick={testConnection} disabled={testing}>
              <IconSpark width={14} height={14} />
              {testing ? '测试中…' : '测试连接'}
            </button>
          </div>
          {testResult && <div className="ai-note">{testResult}</div>}
        </section>

        <section className="card settings-section">
          <h3>数据管理</h3>
          <p className="settings-desc">
            生词、阅读进度、打卡记录全部保存在浏览器 localStorage。换设备时可用 JSON 备份迁移。
          </p>
          <div className="settings-actions">
            <button className="btn" onClick={exportData}>
              导出 JSON 备份
            </button>
            <button className="btn" onClick={() => fileRef.current?.click()}>
              导入备份
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(event) => handleImport(event.target.files?.[0])}
            />
            <button
              className="btn danger"
              onClick={() => {
                if (window.confirm('将清空所有生词、阅读进度与打卡记录，确定继续？')) {
                  resetAll();
                  notify('本地数据已清空');
                }
              }}
            >
              清空本地数据
            </button>
          </div>
        </section>

        <section className="card settings-section">
          <h3>关于 LinguaDesk</h3>
          <p className="settings-desc">
            协同码力实践挑战 · 原创赛道赛题 1「外刊学习助手」参赛作品。
          </p>
          <div className="about-list">
            <div>
              <span>版本</span>
              <strong>1.0.0</strong>
            </div>
            <div>
              <span>内置文章</span>
              <strong>{articles.length} 篇（原创英文）</strong>
            </div>
            <div>
              <span>离线词库</span>
              <strong>{dictionarySize} 词</strong>
            </div>
            <div>
              <span>数据存储</span>
              <strong>浏览器 localStorage</strong>
            </div>
            <div>
              <span>开源许可</span>
              <strong>MIT（依赖见 README）</strong>
            </div>
          </div>
          <p className="settings-desc" style={{ marginTop: 14, marginBottom: 0 }}>
            说明：在线 AI 为可选增强，未配置时所有核心功能（阅读、查词、生词本、复习、统计）均可离线运行。
          </p>
        </section>
      </div>

      {message && <div className="toast">{message}</div>}
    </div>
  );
}
