import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { DDay } from '../DDay/DDay';
import { FieldFooter, FieldHeader } from '../Field/Field';
import { Icon } from '../Icon/Icon';
import { MilestoneChip } from '../MilestoneChip/MilestoneChip';
import { Popup } from '../Popup/Popup';
import { SegmentedControl } from '../SegmentedControl/SegmentedControl';
import { Select, SelectItem } from '../Select/Select';
import { TextAreaField } from '../TextAreaField/TextAreaField';
import { TextInput } from '../TextInput/TextInput';
import { track } from '../../lib/analytics';
import { checkLinks } from '../../lib/checkLinks';
import { NOW } from '../../mocks/queries';
import { AI_USE_LABEL, getTaskDetail, isHttpUrl, submitResult, type SubmissionInput } from '../../mocks/taskDetailQueries';
import type { AiUseLevel, ID, Milestone, Task, Team, TeamDocument } from '../../mocks/types';
import styles from './SubmitPopup.module.css';

const SUMMARY_MAX = 300;
const AI_USES = Object.keys(AI_USE_LABEL) as AiUseLevel[];
/** 출처 칸 최대 개수 (check-link가 한 번에 확인하는 수) */
const SOURCE_MAX = 5;

/** 출처 한 칸. ok: 확인 전 undefined · 확인 중 'checking' · 결과 true/false · 확인 실패 'unknown' */
type SourceDraft = { key: string; url: string; ok?: boolean | 'checking' | 'unknown' };

const newSource = (): SourceDraft => ({ key: crypto.randomUUID(), url: '' });

/** 결과물을 내는 방법: 외부 링크 · 자료실 문서 */
type ResultKind = 'link' | 'document';
const RESULT_KINDS = [
  { value: 'link', label: '링크' },
  { value: 'document', label: '자료실 문서' },
] as const;

const KST_MS = 9 * 3_600_000;
const DAY_MS = 86_400_000;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad2 = (n: number) => String(n).padStart(2, '0');
const kstDay = (iso: string) => Math.floor((Date.parse(iso) + KST_MS) / DAY_MS);
/** 마감까지 남은 날 수 (KST 날짜 기준) */
const daysUntil = (dueAt: string, now: string) => kstDay(dueAt) - kstDay(now);
/** 마감일: '11/16 (월) 18:00' (새 태스크 팝업 마감일 칸과 같은 모양) */
const formatDue = (iso: string) => {
  const d = new Date(Date.parse(iso) + KST_MS);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} (${WEEKDAYS[d.getUTCDay()]}) ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
};

const FORMAT_LABEL: Record<TeamDocument['format'], string> = { docx: 'Word', pdf: 'PDF', online: 'WEON 문서' };

/** '2026-11-10T21:30:00+09:00' → '11/10 수정' */
const editedOn = (iso: string) => {
  const d = new Date(Date.parse(iso) + 9 * 3_600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} 수정`;
};

export type SubmitPopupProps = {
  open: boolean;
  onClose: () => void;
  task: Task;
  team: Team | undefined;
  milestone: Milestone | undefined;
  /** 같은 팀 자료실 문서. 결과물로 고를 수 있어요 (최근 수정 순) */
  documents: TeamDocument[];
  /** 세부 태스크 완료 수 / 전체 수 */
  subtasks: { done: number; total: number };
  now: string;
  /** 제출하기. 실패하면 Error를 던져 주세요 (쓴 내용을 남겨 둬요) */
  onSubmit: (input: SubmissionInput) => Promise<void>;
};

/**
 * 결과물 제출 팝업 (Figma 454:20384). 결과물은 외부 링크나 WEON 자료실 문서로 받아요 (파일 업로드 없음).
 * 핵심 요약은 붙여넣기를 막고 직접 쓰게 해요. 출처 링크는 Edge Function `check-link`로 열리는지 확인하고,
 * 리서치 마일스톤의 태스크는 확인된 출처가 1개 이상 있어야 제출돼요 (Figma MilestoneChip 설명).
 * 제출하면 남은 세부 태스크가 함께 완료되고 태스크가 '완료'로 바뀌어요.
 */
export function SubmitPopup({ open, onClose, task, team, milestone, documents, subtasks, now, onSubmit }: SubmitPopupProps) {
  const formId = useId();
  const ids = { result: useId(), resultLabel: useId(), summary: useId(), ai: useId(), sources: useId() };
  const sourceRequired = milestone?.type === 'research';

  const [resultKind, setResultKind] = useState<ResultKind>('link');
  const [resultUrl, setResultUrl] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [summary, setSummary] = useState('');
  const [aiUse, setAiUse] = useState<AiUseLevel | null>(null);
  const [aiTools, setAiTools] = useState('');
  const [sources, setSources] = useState<SourceDraft[]>(() => [newSource()]);
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const checkAbort = useRef<AbortController | null>(null);

  useEffect(() => () => checkAbort.current?.abort(), []);

  const filled = sources.filter((s) => s.url.trim());
  const errors = {
    result: resultKind === 'link' ? !isHttpUrl(resultUrl) : !documents.some((d) => d.id === documentId),
    summary: !summary.trim() || summary.length > SUMMARY_MAX,
    ai: aiUse === null,
    sourceFormat: filled.some((s) => !isHttpUrl(s.url)),
    sourceMissing: sourceRequired && !filled.some((s) => s.ok === true),
  };
  const show = (error: boolean) => attempted && error;

  const updateSource = (key: string, patch: Partial<SourceDraft>) =>
    setSources((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  /** 출처 링크가 열리는지 확인해요. 결과를 돌려줘요 */
  const verify = async (targets: SourceDraft[]): Promise<Record<string, boolean> | null> => {
    const urls = targets.map((s) => s.url.trim()).filter(isHttpUrl);
    if (urls.length === 0) return {};
    const keys = new Set(targets.map((s) => s.key));
    setSources((list) => list.map((s) => (keys.has(s.key) && isHttpUrl(s.url) ? { ...s, ok: 'checking' } : s)));
    checkAbort.current?.abort();
    const controller = new AbortController();
    checkAbort.current = controller;
    try {
      const results = await checkLinks(urls, controller.signal);
      setSources((list) =>
        list.map((s) => (keys.has(s.key) && s.url.trim() in results ? { ...s, ok: results[s.url.trim()] } : s)),
      );
      return results;
    } catch {
      if (controller.signal.aborted) return null;
      setSources((list) => list.map((s) => (keys.has(s.key) && s.ok === 'checking' ? { ...s, ok: 'unknown' } : s)));
      return null;
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setAttempted(true);
    setSaveError('');
    if (errors.result || errors.summary || errors.ai || errors.sourceFormat) return;

    setSaving(true);
    try {
      // 아직 확인 안 한 출처가 있으면 지금 확인해요
      let checked = Object.fromEntries(
        filled.filter((s) => typeof s.ok === 'boolean').map((s) => [s.url.trim(), s.ok as boolean]),
      );
      const unchecked = filled.filter((s) => typeof s.ok !== 'boolean');
      if (unchecked.length > 0) {
        const results = await verify(unchecked);
        if (results === null && sourceRequired) {
          setSaveError('출처 링크를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
          return;
        }
        checked = { ...checked, ...(results ?? {}) };
      }
      const list = filled.map((s) => ({ url: s.url.trim(), ok: checked[s.url.trim()] === true }));
      if (sourceRequired && !list.some((s) => s.ok)) return;

      const result = resultKind === 'link' ? { kind: 'link' as const, url: resultUrl } : { kind: 'document' as const, documentId };
      await onSubmit({ taskId: task.id, result, summary, aiUse: aiUse!, aiTools, sources: list });
      track('task_submit', { ai_use: aiUse!, sources: list.length, research: sourceRequired, result: resultKind });
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '제출하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  // 아무것도 입력하지 않았으면 dim을 눌러도 바로 닫혀요
  const empty =
    resultKind === 'link' && !resultUrl.trim() && !documentId && !summary.trim() && aiUse === null &&
    !aiTools.trim() && sources.every((s) => !s.url.trim());
  const days = daysUntil(task.dueAt, now);
  const remaining = subtasks.total - subtasks.done;

  return (
    <Popup
      open={open}
      onClose={onClose}
      closeOnDimClick={empty}
      className={styles.popup}
      title="결과물 제출"
      actions={
        <>
          <p className={saveError ? styles.error : styles.note} role={saveError ? 'alert' : undefined}>
            {saveError || `제출하면 ‘완료’로 바뀌어요${sourceRequired ? ' · 확인된 출처 1개 이상 필요' : ''}`}
          </p>
          <Button variant="neutral-weak" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} disabled={saving}>
            제출하기
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.taskLine}>
          {team && (
            <Badge size="medium" type={`team-${team.accent}`}>
              {team.name}
            </Badge>
          )}
          <span className={styles.taskMeta}>
            {task.title} · 마감 {formatDue(task.dueAt)}
          </span>
          <DDay days={days} done={task.status === 'done'} />
          {milestone && <MilestoneChip type={milestone.type} name={milestone.name} />}
        </div>

        <div className={styles.field}>
          <FieldHeader label={<span id={ids.resultLabel}>결과물</span>} htmlFor={ids.result} indicator="required" />
          <SegmentedControl
            className={styles.resultKind}
            options={RESULT_KINDS}
            value={resultKind}
            onValueChange={setResultKind}
            aria-label="결과물 내는 방법"
          />
          {resultKind === 'link' ? (
            <TextInput
              id={ids.result}
              type="url"
              inputMode="url"
              value={resultUrl}
              onChange={(event) => setResultUrl(event.target.value)}
              placeholder="https://  피그마 · 노션 · 드라이브 링크"
              aria-labelledby={ids.resultLabel}
              aria-describedby={`${ids.result}-${show(errors.result) ? 'error' : 'description'}`}
              invalid={show(errors.result)}
              autoFocus
            />
          ) : documents.length > 0 ? (
            <Select
              id={ids.result}
              value={documentId}
              onValueChange={setDocumentId}
              placeholder="자료실 문서를 고르세요"
              aria-labelledby={ids.resultLabel}
              aria-describedby={`${ids.result}-${show(errors.result) ? 'error' : 'description'}`}
              invalid={show(errors.result)}
            >
              {documents.map((d) => (
                <SelectItem key={d.id} value={d.id} description={`${FORMAT_LABEL[d.format]} · ${editedOn(d.updatedAt)}`}>
                  {d.title}
                </SelectItem>
              ))}
            </Select>
          ) : (
            <p id={ids.result} className={styles.emptyDocs}>
              {team?.name ?? '팀'} 자료실에 저장된 문서가 없어요. 팀 프로젝트 홈에서 문서를 쓰고 ‘자료실에 저장하기’를 눌러 주세요.
            </p>
          )}
          <FieldFooter
            description={
              resultKind === 'link'
                ? '파일은 드라이브 등에 올린 뒤 링크로 붙여 주세요.'
                : 'WEON 문서 편집기에서 쓰고 자료실에 저장한 문서를 연결해요.'
            }
            descriptionId={`${ids.result}-description`}
            hasDescription={!show(errors.result)}
            error={
              resultKind === 'document'
                ? '연결할 자료실 문서를 골라 주세요.'
                : resultUrl.trim()
                  ? '링크는 http:// 또는 https://로 시작해야 해요.'
                  : '결과물 링크를 붙여 주세요.'
            }
            errorId={`${ids.result}-error`}
            hasError={show(errors.result)}
          />
        </div>

        <TextAreaField
          id={ids.summary}
          label="핵심 요약"
          indicator="required"
          value={summary}
          onChange={(event) => setSummary(event.target.value)}
          onPaste={(event) => event.preventDefault()}
          placeholder="결과물의 핵심을 직접 써 주세요"
          maxLength={SUMMARY_MAX}
          counter={`${summary.length} / ${SUMMARY_MAX}자`}
          description="붙여넣기는 막혀 있어요. 직접 입력해 주세요."
          status={show(errors.summary) ? 'error' : 'default'}
          error="핵심 요약을 써 주세요."
        />

        <div className={styles.field}>
          <FieldHeader label={<span id={ids.ai}>AI 활용도</span>} htmlFor={`${ids.ai}-0`} indicator="required" />
          <div className={styles.aiOptions} role="group" aria-labelledby={ids.ai}>
            {AI_USES.map((level, index) => (
              <Chip
                key={level}
                id={index === 0 ? `${ids.ai}-0` : undefined}
                size="large"
                shape="square"
                className={styles.aiOption}
                selected={aiUse === level}
                onClick={() => setAiUse(level)}
              >
                {AI_USE_LABEL[level]}
              </Chip>
            ))}
          </div>
          <TextInput
            value={aiTools}
            onChange={(event) => setAiTools(event.target.value)}
            placeholder="사용한 도구 (예: ChatGPT, Claude) · 선택"
            aria-label="사용한 AI 도구"
            maxLength={100}
          />
          <FieldFooter
            error="AI 활용도를 골라 주세요."
            errorId={`${ids.ai}-error`}
            hasError={show(errors.ai)}
            descriptionId=""
            hasDescription={false}
          />
        </div>

        <div className={styles.field}>
          <FieldHeader
            label={<span id={ids.sources}>출처 링크</span>}
            htmlFor={`${ids.sources}-0`}
            indicator={sourceRequired ? 'required' : 'optional'}
          />
          <ul className={styles.sources} aria-labelledby={ids.sources}>
            {sources.map((s, index) => (
              <li key={s.key} className={styles.source}>
                <TextInput
                  id={`${ids.sources}-${index}`}
                  className={styles.sourceInput}
                  type="url"
                  inputMode="url"
                  value={s.url}
                  onChange={(event) => updateSource(s.key, { url: event.target.value, ok: undefined })}
                  onBlur={() => {
                    if (isHttpUrl(s.url) && s.ok === undefined) verify([s]);
                  }}
                  placeholder="https://"
                  aria-label={`출처 링크 ${index + 1}`}
                  invalid={s.ok === false || (attempted && !!s.url.trim() && !isHttpUrl(s.url))}
                  showSuffix={s.ok !== undefined}
                  suffixText={<SourceStatus ok={s.ok} />}
                />
                {sources.length > 1 && (
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => setSources((list) => list.filter((item) => item.key !== s.key))}
                    aria-label={`출처 링크 ${index + 1} 삭제`}
                  >
                    삭제
                  </button>
                )}
              </li>
            ))}
          </ul>
          <FieldFooter
            error={
              errors.sourceFormat
                ? '링크는 http:// 또는 https://로 시작해야 해요.'
                : '리서치 태스크는 확인된 출처가 1개 이상 필요해요.'
            }
            errorId={`${ids.sources}-error`}
            hasError={show(errors.sourceFormat) || (attempted && !saving && errors.sourceMissing)}
            descriptionId=""
            hasDescription={false}
          />
          {sources.length < SOURCE_MAX && (
            <button type="button" className={styles.add} onClick={() => setSources((list) => [...list, newSource()])}>
              + 출처 추가
            </button>
          )}
        </div>

        {subtasks.total > 0 && (
          <p className={styles.ruleNote}>
            {remaining > 0
              ? `세부 태스크 ${subtasks.done}/${subtasks.total} 완료 · 남은 ${remaining}개는 제출하면 함께 완료 처리돼요`
              : `세부 태스크 ${subtasks.total}개를 모두 완료했어요`}
          </p>
        )}
      </form>
    </Popup>
  );
}

/** 출처 칸 오른쪽 확인 결과 */
function SourceStatus({ ok }: { ok: SourceDraft['ok'] }) {
  if (ok === 'checking') return <span className={styles.checking}>확인 중…</span>;
  if (ok === true)
    return (
      <span className={styles.ok}>
        <Icon name="check" size={16} />
        확인됨
      </span>
    );
  if (ok === false)
    return (
      <span className={styles.bad}>
        <Icon name="alert-triangle" fill size={16} />
        열 수 없는 링크
      </span>
    );
  if (ok === 'unknown') return <span className={styles.checking}>확인하지 못했어요</span>;
  return null;
}

export type TaskSubmitPopupProps = {
  taskId: ID;
  open: boolean;
  onClose: () => void;
  /** 제출이 끝났을 때 (태스크가 '완료'로 바뀐 뒤). 화면을 다시 읽을 때 써요 */
  onSubmitted?: () => void;
  now?: string;
};

/**
 * 태스크 id만 받아 필요한 데이터를 읽고 제출까지 하는 결과물 제출 팝업.
 * StatusMenu에서 '완료'를 고르면 어느 화면이든 이 팝업이 열려요.
 */
export function TaskSubmitPopup({ taskId, open, onClose, onSubmitted, now = NOW }: TaskSubmitPopupProps) {
  const data = useMemo(() => (open ? getTaskDetail(taskId) : undefined), [taskId, open]);
  if (!data) return null;
  return (
    <SubmitPopup
      open={open}
      onClose={onClose}
      task={data.task}
      team={data.team}
      milestone={data.milestone}
      documents={data.documents}
      subtasks={data.task.subtasks ?? { done: 0, total: 0 }}
      now={now}
      onSubmit={async (input) => {
        await submitResult(input);
        onSubmitted?.();
      }}
    />
  );
}

export default SubmitPopup;
