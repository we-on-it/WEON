import { useId, useState, type FormEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { DropdownMenu, MenuCheckboxItem } from '../../components/Dropdown/Dropdown';
import { FieldHeader } from '../../components/Field/Field';
import { Icon } from '../../components/Icon/Icon';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { isHttpUrl } from '../../mocks/taskDetailQueries';
import type { ID, Subtask } from '../../mocks/types';
import styles from './TaskDetail.module.css';

export type ReportValues = { subtaskIds: ID[]; link: string; memo: string };

export type ReportPanelProps = {
  /** 아직 안 끝난 세부 태스크 (고를 수 있는 것) */
  openSubtasks: Subtask[];
  /** 마지막 보고 시각 문구 (예: '11/12 14:20'). 없으면 보고한 적 없음 */
  lastReportedAt?: string;
  /** 보고하기. 실패하면 Error를 던져 주세요 (입력한 내용을 남겨 둬요) */
  onSubmit: (values: ReportValues) => Promise<void>;
};

/**
 * 진행 상황 보고 패널 (Figma 893:23137). 완료한 세부 태스크(여러 개) · 중간 결과물 링크 · 한 줄 메모. 모두 선택이에요.
 * 보고하면 고른 세부 태스크가 완료되고, 팀 프로젝트 히스토리에도 올라가요.
 */
export function ReportPanel({ openSubtasks, lastReportedAt, onSubmit }: ReportPanelProps) {
  const ids = { subtasks: useId(), link: useId(), memo: useId() };
  const [picked, setPicked] = useState<ID[]>([]);
  const [link, setLink] = useState('');
  const [memo, setMemo] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const linkInvalid = link.trim() !== '' && !isHttpUrl(link);
  const empty = picked.length === 0 && !link.trim() && !memo.trim();
  const pickedTitles = openSubtasks.filter((s) => picked.includes(s.id)).map((s) => s.title);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    if (linkInvalid || empty) return;
    setSaving(true);
    setError('');
    try {
      await onSubmit({ subtaskIds: picked, link, memo });
      setPicked([]);
      setLink('');
      setMemo('');
      setAttempted(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : '보고하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section id="report" className={styles.panel} aria-labelledby="report-title">
      <div className={styles.panelHead}>
        <h2 id="report-title" className={styles.panelTitle}>
          진행 상황 보고
        </h2>
        <p className={styles.panelMeta}>{lastReportedAt ? `마지막 보고 ${lastReportedAt}` : '아직 보고하지 않았어요'}</p>
      </div>
      <form className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.field}>
          <FieldHeader label="완료한 세부 태스크" htmlFor={ids.subtasks} indicator="optional" />
          <DropdownMenu
            width="var(--radix-dropdown-menu-trigger-width)"
            trigger={
              <button type="button" id={ids.subtasks} className={styles.multiTrigger} disabled={openSubtasks.length === 0}>
                <span className={styles.multiValue} data-placeholder={pickedTitles.length === 0 || undefined}>
                  {openSubtasks.length === 0
                    ? '남은 세부 태스크가 없어요'
                    : pickedTitles.length === 0
                      ? '이번에 끝낸 세부 태스크를 골라 주세요'
                      : pickedTitles.length === 1
                        ? pickedTitles[0]
                        : `${pickedTitles[0]} 외 ${pickedTitles.length - 1}개`}
                </span>
                <Icon name="chevron-down" size={16} />
              </button>
            }
          >
            {openSubtasks.map((s) => (
              <MenuCheckboxItem
                key={s.id}
                label={s.title}
                description={s.detail ?? undefined}
                checked={picked.includes(s.id)}
                onCheckedChange={(checked) =>
                  setPicked((list) => (checked ? [...list, s.id] : list.filter((id) => id !== s.id)))
                }
              />
            ))}
          </DropdownMenu>
        </div>
        <TextInputField
          id={ids.link}
          label="중간 결과물 링크"
          indicator="optional"
          type="url"
          inputMode="url"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://  피그마 · 노션 · 드라이브 링크"
          status={attempted && linkInvalid ? 'error' : 'default'}
          error="링크는 http:// 또는 https://로 시작해야 해요."
        />
        <TextInputField
          id={ids.memo}
          label="한 줄 메모"
          indicator="optional"
          value={memo}
          onChange={(event) => setMemo(event.target.value)}
          placeholder="이번에 바뀐 점을 짧게 적어 주세요"
          maxLength={100}
        />
        <div className={styles.formFooter}>
          <p className={attempted && (empty || error) ? styles.formError : styles.caption} role={error ? 'alert' : undefined}>
            {error ||
              (attempted && empty
                ? '완료한 세부 태스크, 링크, 메모 중 하나는 적어 주세요.'
                : '보고하면 고른 세부 태스크가 완료 처리되고, 팀 프로젝트 히스토리에도 올라가요.')}
          </p>
          <Button type="submit" disabled={saving}>
            보고하기
          </Button>
        </div>
      </form>
    </section>
  );
}

export default ReportPanel;
