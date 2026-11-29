import { useEffect, useRef, useState } from 'react';
import aiIconUrl from '../../assets/icons/16/ai.svg?url';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { CheckboxIcon } from '../../components/Dropdown/Dropdown';
import { Skeleton } from '../../components/Skeleton/Skeleton';
import { TextInput } from '../../components/TextInput/TextInput';
import { parseSubtaskLines, streamAiTask, type AiSubtask, type AiTaskInput } from '../../lib/aiTask';
import type { Subtask } from '../../mocks/types';
import styles from './TaskDetail.module.css';

type Suggestion = AiSubtask & { key: string; checked: boolean };

export type SubtaskPanelProps = {
  subtasks: Subtask[];
  /** 0~100 (세부 태스크 완료 비율) */
  progress: number;
  done: boolean;
  onToggle: (subtask: Subtask, done: boolean) => void;
  /** 맨 아래에 추가. 실패하면 Error를 던져 주세요 (입력한 글자를 남겨 둬요) */
  onAdd: (title: string) => Promise<void>;
  /** AI 추천에 넘길 태스크 정보. 있으면 추가 줄에 'AI 추천' 버튼이 생겨요 (onAddMany도 같이) */
  aiInput?: AiTaskInput;
  /** AI가 추천한 세부 태스크 중 고른 것들을 한 번에 추가. 실패하면 Error를 던져 주세요 (추천 목록을 남겨 둬요) */
  onAddMany?: (items: AiSubtask[]) => Promise<void>;
};

/**
 * 세부 태스크 패널 (Figma 893:23096). 진행률 막대 · 체크 목록 · '+ 세부 태스크 추가'.
 * 체크하면 바로 저장되고 진행률이 다시 계산돼요.
 */
export function SubtaskPanel({ subtasks, progress, done, onToggle, onAdd, aiInput, onAddMany }: SubtaskPanelProps) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const doneCount = subtasks.filter((s) => s.done).length;
  const addArea = useRef<HTMLDivElement>(null);

  /** AI 추천 목록. null이면 안 보여요. waiting은 첫 글자가 오기 전 (그동안 스켈레톤) */
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [ai, setAi] = useState<'waiting' | 'streaming' | null>(null);
  const [aiError, setAiError] = useState('');
  const aiAbort = useRef<AbortController | null>(null);
  useEffect(() => () => aiAbort.current?.abort(), []);
  const canUseAi = !!aiInput && !!onAddMany;
  const picked = suggestions?.filter((s) => s.checked) ?? [];

  /** 세부 태스크를 AI로 추천받아요 (Edge Function ai-task · subtasks). 이미 있는 이름과 같은 건 빼요 */
  const generate = async () => {
    if (!aiInput || ai) return;
    aiAbort.current?.abort();
    const controller = new AbortController();
    aiAbort.current = controller;
    const existing = new Set(subtasks.map((s) => s.title.trim()));
    const keys: string[] = [];
    setSuggestions([]);
    setAiError('');
    setAi('waiting');
    try {
      await streamAiTask(
        'subtasks',
        aiInput,
        (text) => {
          setAi('streaming');
          const items = parseSubtaskLines(text).filter((item) => !existing.has(item.title));
          while (keys.length < items.length) keys.push(crypto.randomUUID());
          setSuggestions((previous) =>
            items.map((item, i) => ({ ...item, key: keys[i], checked: previous?.find((p) => p.key === keys[i])?.checked ?? true })),
          );
        },
        controller.signal,
      );
    } catch (error) {
      if (controller.signal.aborted) return;
      setAiError(error instanceof Error ? error.message : 'AI로 만들지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (aiAbort.current === controller) {
        aiAbort.current = null;
        setAi(null);
      }
    }
  };

  const closeSuggestions = () => {
    aiAbort.current?.abort();
    aiAbort.current = null;
    setAi(null);
    setSuggestions(null);
    setAiError('');
  };

  const addPicked = async () => {
    if (!onAddMany || !picked.length || saving || ai) return;
    setSaving(true);
    try {
      await onAddMany(picked.map(({ title, detail }) => ({ title, detail })));
      closeSuggestions();
      setAdding(false);
      setTitle('');
    } catch {
      // 목록은 남겨 둬요 (에러는 부모가 토스트로 알려요)
    } finally {
      setSaving(false);
    }
  };

  const add = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onAdd(title);
      setTitle('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="subtask-title">
      <div className={styles.panelHead}>
        <h2 id="subtask-title" className={styles.panelTitle}>
          세부 태스크
        </h2>
        {subtasks.length > 0 && (
          <span className={styles.panelSummary}>
            {doneCount}/{subtasks.length} 완료 · {progress}%
          </span>
        )}
      </div>
      {subtasks.length > 0 && (
        <div
          className={styles.progress}
          role="progressbar"
          aria-label="세부 태스크 진행률"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          data-done={done || undefined}
        >
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
      )}
      {subtasks.length > 0 ? (
        <ul className={styles.list}>
          {subtasks.map((s) => (
            <li key={s.id} className={styles.listItem}>
              <button
                type="button"
                role="checkbox"
                aria-checked={s.done}
                className={styles.checkRow}
                onClick={() => onToggle(s, !s.done)}
              >
                <CheckboxIcon checked={s.done} size={20} className={styles.checkIcon} />
                <span className={styles.subtaskText}>
                  <span className={styles.subtaskTitle}>{s.title}</span>
                  {s.detail && <span className={styles.subtaskDetail}>{s.detail}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        !adding && <p className={styles.empty}>세부 태스크로 나누면 진행률이 자동으로 계산돼요.</p>
      )}
      {adding ? (
        <div className={styles.addRow} ref={addArea}>
          <TextInput
            className={styles.addInput}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault();
                add();
              }
              if (event.key === 'Escape') {
                setAdding(false);
                setTitle('');
              }
            }}
            onBlur={(event) => {
              // 옆의 'AI 추천'을 누르는 중이거나 추천 목록이 열려 있으면 줄을 닫지 않아요
              if (addArea.current?.contains(event.relatedTarget as Node | null) || suggestions) return;
              if (!title.trim()) setAdding(false);
            }}
            placeholder="세부 태스크"
            aria-label="새 세부 태스크"
            maxLength={100}
            showSuffix
            disabled={saving}
            autoFocus
          />
          {canUseAi && (
            <Button
              size="small"
              variant="neutral-weak"
              className={styles.aiButton}
              icon={<span className={styles.aiIcon} style={{ ['--ai-icon' as string]: `url("${aiIconUrl}")` }} aria-hidden />}
              onClick={generate}
              disabled={!!ai || saving}
              aria-label="세부 태스크 AI로 추천받기"
            >
              <span className={styles.aiLabel}>AI 추천</span>
            </Button>
          )}
        </div>
      ) : (
        <button type="button" className={styles.linkButton} onClick={() => setAdding(true)}>
          + 세부 태스크 추가
        </button>
      )}
      {suggestions && (
        <div className={styles.aiBox} aria-busy={!!ai || undefined} aria-label="AI 추천 세부 태스크" role="group">
          <p className={styles.aiBoxHead}>
            <Badge type="ai" size="small">AI 추천</Badge>
            <span>{ai ? '세부 태스크를 나누고 있어요…' : '추가할 세부 태스크를 골라 주세요'}</span>
          </p>
          {ai === 'waiting' ? (
            <div className={styles.aiSkeleton} aria-hidden>
              <Skeleton height={20} width="60%" />
              <Skeleton height={20} width="72%" />
              <Skeleton height={20} width="48%" />
            </div>
          ) : (
            suggestions.length > 0 && (
              <ul className={styles.list}>
                {suggestions.map((item) => (
                  <li key={item.key} className={styles.listItem}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.checked}
                      className={styles.checkRow}
                      onClick={() =>
                        setSuggestions((list) => list?.map((s) => (s.key === item.key ? { ...s, checked: !s.checked } : s)) ?? null)
                      }
                    >
                      <CheckboxIcon checked={item.checked} size={20} className={styles.checkIcon} />
                      <span className={styles.subtaskText}>
                        <span className={styles.subtaskTitle}>{item.title}</span>
                        {item.detail && <span className={styles.subtaskDetail}>{item.detail}</span>}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
          {!ai && !aiError && suggestions.length === 0 && <p className={styles.empty}>새로 추천할 세부 태스크가 없어요.</p>}
          {aiError && <p className={styles.aiError} role="alert">{aiError}</p>}
          <div className={styles.aiActions}>
            <Button size="small" variant="neutral-ghost" icon="refresh" onClick={generate} disabled={!!ai || saving}>
              다시 추천
            </Button>
            <span className={styles.aiActionsEnd}>
              <Button size="small" variant="neutral-outlined" onClick={closeSuggestions} disabled={saving}>
                취소
              </Button>
              <Button size="small" onClick={addPicked} disabled={!!ai || saving || !picked.length}>
                {picked.length ? `${picked.length}개 추가` : '추가'}
              </Button>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

export default SubtaskPanel;
