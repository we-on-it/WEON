import { useState } from 'react';
import { CheckboxIcon } from '../../components/Dropdown/Dropdown';
import { TextInput } from '../../components/TextInput/TextInput';
import type { Subtask } from '../../mocks/types';
import styles from './TaskDetail.module.css';

export type SubtaskPanelProps = {
  subtasks: Subtask[];
  /** 0~100 (세부 태스크 완료 비율) */
  progress: number;
  done: boolean;
  onToggle: (subtask: Subtask, done: boolean) => void;
  /** 맨 아래에 추가. 실패하면 Error를 던져 주세요 (입력한 글자를 남겨 둬요) */
  onAdd: (title: string) => Promise<void>;
};

/**
 * 세부 태스크 패널 (Figma 893:23096). 진행률 막대 · 체크 목록 · '+ 세부 태스크 추가'.
 * 체크하면 바로 저장되고 진행률이 다시 계산돼요.
 */
export function SubtaskPanel({ subtasks, progress, done, onToggle, onAdd }: SubtaskPanelProps) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const doneCount = subtasks.filter((s) => s.done).length;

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
        <div className={styles.addRow}>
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
            onBlur={() => {
              if (!title.trim()) setAdding(false);
            }}
            placeholder="세부 태스크"
            aria-label="새 세부 태스크"
            maxLength={100}
            showSuffix
            disabled={saving}
            autoFocus
          />
        </div>
      ) : (
        <button type="button" className={styles.linkButton} onClick={() => setAdding(true)}>
          + 세부 태스크 추가
        </button>
      )}
    </section>
  );
}

export default SubtaskPanel;
