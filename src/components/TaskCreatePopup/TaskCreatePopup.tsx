import { useEffect, useId, useMemo, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from 'react';
import { parseSubtaskLines, streamAiTask, type AiTaskKind } from '../../lib/aiTask';
import { createTask, getCurrentTeamMilestone, getCurrentUser, getMyTeams, getTeamMembers, getTeamMilestones, kstDateString, NOW } from '../../mocks/queries';
import { getSubtasks, updateTask } from '../../mocks/taskDetailQueries';
import type { ID, Subtask, Task } from '../../mocks/types';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { DatePicker } from '../DateField/DatePicker';
import { parseIsoDate, startOfDay, toIsoDate } from '../DateField/dateUtils';
import { FieldFooter, FieldHeader, type FieldAction } from '../Field/Field';
import { Icon } from '../Icon/Icon';
import { Popup } from '../Popup/Popup';
import { Select, SelectItem } from '../Select/Select';
import { Skeleton, SkeletonGroup } from '../Skeleton/Skeleton';
import { TextAreaField } from '../TextAreaField/TextAreaField';
import aiIconUrl from '../../assets/icons/16/ai.svg?url';
import styles from './TaskCreatePopup.module.css';

export type TaskCreatePopupProps = {
  /** 열림 여부 */
  open: boolean;
  onClose: () => void;
  /** 처음에 골라 둘 팀 (팀 프로젝트 홈에서는 보고 있는 팀). 없으면 비워 둬요 */
  defaultTeamId?: ID;
  /** 만들기가 끝났을 때. 만든 태스크를 넘겨요 */
  onCreated?: (task: Task) => void;
  /**
   * 고칠 태스크 (태스크 상세의 '태스크 수정'). 주면 수정 모드예요:
   * 원래 값을 채워 두고, 팀은 바꿀 수 없고, 버튼이 '저장'이 돼요
   */
  task?: Task;
  savedSubtasks?: Subtask[];
  /** 수정 모드에서 저장이 끝났을 때. 고친 태스크를 넘겨요 */
  onSaved?: (task: Task) => void;
};

/** id가 있으면 원래 있던 세부 태스크 (수정 모드) */
type SubtaskDraft = { key: string; id?: string; title: string; detail: string };

/** 담당자 Select에서 '담당자 없음'을 나타내는 값 (Radix Select는 빈 값을 못 써서) */
const NO_ASSIGNEE = 'none';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 마감 시각 고르기: 30분 단위 + 하루 끝(23:59) */
const TIMES = [
  ...Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`),
  '23:59',
];

/** '2026-11-19' → '11/19 (목)' */
function formatDate(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${m}/${d} (${weekday})`;
}

/** 시각 → 한국 날짜 '11/9' (DB가 UTC 시각으로 줘도 한국 날짜로) */
const monthDay = (iso: string) => {
  const day = kstDateString(iso);
  return `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
};

/** 지금 진행 중인 마일스톤 (모든 화면 공통 기준). 없으면 비워 둬요 */
const currentMilestoneId = (teamId: ID) => getCurrentTeamMilestone(teamId)?.id ?? '';

const newSubtask = (): SubtaskDraft => ({ key: crypto.randomUUID(), title: '', detail: '' });

/** KST 문자열 → ['2026-11-19', '18:00'] */
const splitDue = (iso: string): [string, string] => [iso.slice(0, 10), iso.slice(11, 16)];

/**
 * 새 태스크 팝업 (Figma 893:29239 '개인 -> 새 태스크').
 * 팀 · 마일스톤 · 마감일이 필수예요. 담당자는 그 팀 팀원 중에서 고르고 기본은 나예요. '담당자 없음'으로 비워 둘 수도 있어요.
 * 팀을 고르기 전에는 담당자 · 마일스톤이 비활성이에요.
 * '프로젝트 핵심 태스크예요'는 팀 공통 값(tasks.is_core)으로 저장돼요.
 */
export function TaskCreatePopup({ open, onClose, defaultTeamId, onCreated, task: editing, savedSubtasks, onSaved }: TaskCreatePopupProps) {
  const me = getCurrentUser();
  const teams = getMyTeams();
  const formId = useId();
  const ids = { team: useId(), assignee: useId(), milestone: useId(), due: useId(), time: useId(), core: useId(), description: useId(), subtasks: useId() };

  const [title, setTitle] = useState(editing?.title ?? '');
  const [teamId, setTeamId] = useState(editing?.teamId ?? defaultTeamId ?? '');
  const [assigneeId, setAssigneeId] = useState<ID | null>(editing ? editing.assigneeId : me.id);
  const [milestoneId, setMilestoneId] = useState(
    () => editing?.milestoneId ?? (defaultTeamId ? currentMilestoneId(defaultTeamId) : ''),
  );
  /** 마일스톤을 자동으로 골라 둔 상태인지. 사용자가 직접 바꾸면 'AI 추천' 뱃지를 숨겨요 (수정 모드는 처음부터 숨김) */
  const [milestoneSuggested, setMilestoneSuggested] = useState(!editing);
  const [dueDate, setDueDate] = useState(editing ? splitDue(editing.dueAt)[0] : '');
  const [dueTime, setDueTime] = useState(editing ? splitDue(editing.dueAt)[1] : '18:00');
  const [core, setCore] = useState(editing?.core ?? false);
  const [description, setDescription] = useState(editing?.description ?? '');
  const [subtasks, setSubtasks] = useState<SubtaskDraft[]>(() =>
    editing
      ? (savedSubtasks ?? getSubtasks(editing.id)).map((s) => ({ key: s.id, id: s.id, title: s.title, detail: s.detail ?? '' }))
      : [],
  );
  const [saveError, setSaveError] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  /** AI로 만드는 중인 칸. waiting은 첫 글자가 오기 전 (그동안 스켈레톤) */
  const [ai, setAi] = useState<{ kind: AiTaskKind; waiting: boolean } | null>(null);
  /** AI가 채운 뒤 사용자가 아직 안 고친 칸 ('AI 생성' 뱃지) */
  const [aiMade, setAiMade] = useState<Record<AiTaskKind, boolean>>({ description: false, subtasks: false });
  const [aiError, setAiError] = useState<Partial<Record<AiTaskKind, string>>>({});
  const aiAbort = useRef<AbortController | null>(null);
  const dateRef = useRef<HTMLButtonElement>(null);
  /** 마감일 달력 (DateField와 같은 DatePicker) */
  const [dateOpen, setDateOpen] = useState(false);
  const focusKey = useRef<string | null>(null);

  const milestones = useMemo(() => (teamId ? getTeamMilestones(teamId) : []), [teamId]);
  const members = useMemo(() => (teamId ? getTeamMembers(teamId) : []), [teamId]);
  const assignee = members.find((m) => m.id === assigneeId);
  const milestone = milestones.find((m) => m.id === milestoneId);

  // 팝업이 닫히면 만들던 것을 멈춰요
  useEffect(() => () => aiAbort.current?.abort(), []);

  const errors = {
    title: !title.trim(),
    team: !teamId,
    milestone: !milestoneId,
    due: !dueDate,
  };

  const changeTeam = (next: ID) => {
    setTeamId(next);
    setAssigneeId(me.id);
    setMilestoneId(currentMilestoneId(next));
    setMilestoneSuggested(true);
  };

  /** 사용자가 세부 태스크를 직접 고치면 'AI 생성' 뱃지를 떼요 */
  const editSubtasks = (update: (list: SubtaskDraft[]) => SubtaskDraft[]) => {
    setSubtasks(update);
    setAiMade((made) => ({ ...made, subtasks: false }));
  };

  const updateSubtask = (key: string, patch: Partial<SubtaskDraft>) =>
    editSubtasks((list) => list.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  /**
   * 설명 · 세부 태스크를 AI로 만들어 칸을 덮어써요 (Edge Function ai-task, Claude Haiku 5.5).
   * 첫 글자가 오기 전까지 스켈레톤을 보이고, 그다음엔 오는 대로 글자를 채워요. 실패하면 원래 내용으로 되돌려요.
   */
  const generate = async (kind: AiTaskKind) => {
    if (ai) return;
    if (!title.trim()) {
      setAiError((e) => ({ ...e, [kind]: '태스크 제목을 먼저 입력해 주세요.' }));
      return;
    }
    const controller = new AbortController();
    aiAbort.current = controller;
    const before = { description, subtasks };
    setAi({ kind, waiting: true });
    setAiError((e) => ({ ...e, [kind]: undefined }));
    setAiMade((made) => ({ ...made, [kind]: false }));
    if (kind === 'description') setDescription('');
    else setSubtasks([]);

    const keys: string[] = [];
    const input = {
      title: title.trim(),
      team: teams.find((team) => team.id === teamId)?.name,
      assignee: assignee?.name,
      milestone: milestone?.name,
      due: dueDate ? `${formatDate(dueDate)} ${dueTime}` : undefined,
      core,
    };
    try {
      await streamAiTask(
        kind,
        input,
        (text) => {
          setAi({ kind, waiting: false });
          if (kind === 'description') {
            setDescription(text.trimStart());
            return;
          }
          const items = parseSubtaskLines(text);
          while (keys.length < items.length) keys.push(crypto.randomUUID());
          setSubtasks(items.map((item, i) => ({ key: keys[i], title: item.title, detail: item.detail })));
        },
        controller.signal,
      );
      if (kind === 'description') setDescription((text) => text.trim());
      setAiMade((made) => ({ ...made, [kind]: true }));
    } catch (error) {
      if (controller.signal.aborted) return;
      if (kind === 'description') setDescription(before.description);
      else setSubtasks(before.subtasks);
      setAiError((e) => ({ ...e, [kind]: error instanceof Error ? error.message : 'AI로 만들지 못했어요.' }));
    } finally {
      if (aiAbort.current === controller) {
        aiAbort.current = null;
        setAi(null);
      }
    }
  };

  const addSubtask = () => {
    const item = newSubtask();
    focusKey.current = item.key;
    editSubtasks((list) => [...list, item]);
  };

  const moveSubtask = (from: string, to: string) => {
    if (from === to) return;
    editSubtasks((list) => {
      const next = [...list];
      const fromIndex = next.findIndex((s) => s.key === from);
      const [item] = next.splice(fromIndex, 1);
      next.splice(next.findIndex((s) => s.key === to), 0, item);
      return next;
    });
  };

  const onDragOver = (event: DragEvent, key: string) => {
    if (!dragKey) return;
    event.preventDefault();
    moveSubtask(dragKey, key);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (Object.values(errors).some(Boolean)) {
      setAttempted(true);
      return;
    }
    setSaving(true);
    setSaveError('');
    const fields = {
      milestoneId,
      assigneeId,
      title: title.trim(),
      dueAt: `${dueDate}T${dueTime}:00+09:00`,
      core,
      description: description.trim(),
    };
    const list = subtasks
      .filter((s) => s.title.trim())
      .map((s) => ({ id: s.id, title: s.title.trim(), detail: s.detail.trim() || null }));
    try {
      if (editing) {
        onSaved?.(await updateTask({ taskId: editing.id, ...fields, subtasks: list }));
      } else {
        onCreated?.(await createTask({ teamId, ...fields, subtasks: list }));
      }
      onClose();
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : '저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  const show = (error: boolean) => attempted && error;

  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify([
    title, teamId, assigneeId, milestoneId, dueDate, dueTime, core, description,
    subtasks.map((s) => [s.title, s.detail]),
  ]);
  const [initialSnapshot] = useState(snapshot);

  return (
    <Popup
      open={open}
      onClose={onClose}
      closeOnDimClick={snapshot === initialSnapshot}
      className={styles.popup}
      aria-label={editing ? '태스크 수정' : '새 태스크'}
      actions={
        <>
          {saveError && (
            <p className={styles.saveError} role="alert">
              {saveError}
            </p>
          )}
          <Button variant="neutral-weak" onClick={onClose}>
            취소
          </Button>
          <Button type="submit" form={formId} disabled={saving}>
            {editing ? '저장' : '만들기'}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <div className={styles.titleField}>
          <input
            className={styles.title}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="태스크 제목"
            aria-label="태스크 제목"
            aria-required
            aria-invalid={show(errors.title) || undefined}
            aria-describedby={show(errors.title) ? `${formId}-title-error` : undefined}
            autoFocus
          />
          <FieldError id={`${formId}-title-error`} show={show(errors.title)}>
            태스크 제목을 입력해 주세요.
          </FieldError>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <FieldHeader label="팀" htmlFor={ids.team} indicator="required" />
            <Select
              id={ids.team}
              className={styles.control}
              aria-describedby={show(errors.team) ? `${ids.team}-error` : undefined}
              value={teamId}
              onValueChange={changeTeam}
              placeholder="팀 선택"
              invalid={show(errors.team)}
              disabled={!!editing}
              required
            >
              {teams.map((team) => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </Select>
            <FieldError id={`${ids.team}-error`} show={show(errors.team)}>
              팀을 골라 주세요.
            </FieldError>
          </div>
          <div className={styles.field}>
            <FieldHeader label="담당자" htmlFor={ids.assignee} />
            <Select
              id={ids.assignee}
              className={`${styles.control} ${styles.assignee}`}
              value={teamId ? (assigneeId ?? NO_ASSIGNEE) : ''}
              onValueChange={(next) => setAssigneeId(next === NO_ASSIGNEE ? null : next)}
              placeholder="팀을 먼저 골라 주세요"
              disabled={!teamId}
              leading={assignee && <MemberAvatar name={assignee.name} src={assignee.avatarUrl} />}
            >
              <SelectItem value={NO_ASSIGNEE} className={styles.assigneeItem}>
                담당자 없음
              </SelectItem>
              {members.map((m) => (
                <SelectItem
                  key={m.id}
                  value={m.id}
                  className={styles.assigneeItem}
                  leading={<MemberAvatar name={m.name} src={m.avatarUrl} />}
                >
                  {m.id === me.id ? `${m.name} (나)` : m.name}
                </SelectItem>
              ))}
            </Select>
          </div>
        </div>

        <div className={styles.field}>
          <FieldHeader label="마일스톤" htmlFor={ids.milestone} indicator="required" />
          <Select
            id={ids.milestone}
            className={styles.control}
            aria-describedby={show(errors.milestone) ? `${ids.milestone}-error` : undefined}
            value={milestoneId}
            onValueChange={(next) => {
              setMilestoneId(next);
              setMilestoneSuggested(false);
            }}
            placeholder={teamId ? '마일스톤 선택' : '팀을 먼저 골라 주세요'}
            disabled={!teamId}
            invalid={show(errors.milestone)}
            leading={<Icon name="flag" size={16} fill />}
            description={milestone && `${monthDay(milestone.startAt)} – ${monthDay(milestone.endAt)}`}
            // TODO(AI): 지금은 기간으로만 골라요. 제목·설명을 보고 AI가 마일스톤을 추천하게 바꾸기
            trailing={
              milestone && milestoneSuggested ? (
                <Badge type="ai" size="small">
                  AI 추천
                </Badge>
              ) : undefined
            }
            required
          >
            {milestones.map((m) => (
              <SelectItem
                key={m.id}
                value={m.id}
                leading={<Icon name="flag" size={16} fill />}
                description={`${monthDay(m.startAt)} – ${monthDay(m.endAt)}`}
              >
                {m.name}
              </SelectItem>
            ))}
          </Select>
          <FieldError id={`${ids.milestone}-error`} show={show(errors.milestone)}>
            마일스톤을 골라 주세요.
          </FieldError>
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <FieldHeader label="마감일" htmlFor={ids.due} indicator="required" />
            <div className={styles.dueInputs}>
              <button
                type="button"
                className={[styles.box, styles.date, show(errors.due) && styles.invalid].filter(Boolean).join(' ')}
                ref={dateRef}
                id={ids.due}
                aria-haspopup="dialog"
                aria-expanded={dateOpen}
                aria-required
                aria-invalid={show(errors.due) || undefined}
                aria-describedby={[`${ids.due}-value`, show(errors.due) && `${ids.due}-error`].filter(Boolean).join(' ')}
                onClick={() => setDateOpen((o) => !o)}
              >
                <span className={dueDate ? styles.value : styles.placeholder} id={`${ids.due}-value`}>
                  {dueDate ? formatDate(dueDate) : '날짜 선택'}
                </span>
                <Icon name="calendar" size={16} />
              </button>
              {dateOpen && (
                <DatePicker
                  aria-label="마감일 선택"
                  anchorRef={dateRef}
                  value={parseIsoDate(dueDate)}
                  today={startOfDay(new Date(NOW))}
                  onSelect={(d) => {
                    setDueDate(toIsoDate(d));
                    setDateOpen(false);
                    dateRef.current?.focus();
                  }}
                  onClose={(reason) => {
                    setDateOpen(false);
                    if (reason === 'escape') dateRef.current?.focus();
                  }}
                />
              )}
              <Select className={styles.time} aria-label="마감 시각" value={dueTime} onValueChange={setDueTime}>
                {(TIMES.includes(dueTime) ? TIMES : [...TIMES, dueTime].sort()).map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
              </Select>
            </div>
            <FieldError id={`${ids.due}-error`} show={show(errors.due)}>
              마감일을 골라 주세요.
            </FieldError>
          </div>
          <div className={styles.field}>
            <FieldHeader label="핵심" htmlFor={ids.core} />
            <label className={styles.checkbox}>
              <input id={ids.core} type="checkbox" checked={core} onChange={(event) => setCore(event.target.checked)} />
              <span className={styles.checkboxBox} aria-hidden>
                <Icon name="check" size={16} />
              </span>
              프로젝트 핵심 태스크예요
            </label>
          </div>
        </div>

        <div className={styles.aiField}>
          <TextAreaField
            id={ids.description}
            label="설명"
            badge={aiMade.description ? 'AI 생성' : undefined}
            action={aiAction('설명 AI로 생성', () => generate('description'), !!ai)}
            value={description}
            onChange={(event) => {
              setDescription(event.target.value);
              setAiMade((made) => ({ ...made, description: false }));
            }}
            readOnly={ai?.kind === 'description'}
            aria-busy={ai?.kind === 'description' || undefined}
            placeholder={ai?.kind === 'description' ? '' : '어떤 일을 하는 태스크인지 적어 주세요'}
            status={aiError.description ? 'error' : 'default'}
            error={aiError.description}
          />
          {ai?.kind === 'description' && ai.waiting && (
            <SkeletonGroup label="설명을 만드는 중" className={styles.descriptionSkeleton}>
              <Skeleton height={14} />
              <Skeleton height={14} />
              <Skeleton width="60%" height={14} />
            </SkeletonGroup>
          )}
        </div>

        <div className={styles.field}>
          <FieldHeader
            label={<span id={ids.subtasks}>세부 태스크</span>}
            htmlFor={`${ids.subtasks}-first`}
            badge={aiMade.subtasks ? 'AI 생성' : undefined}
            action={aiAction('세부 태스크 AI로 생성', () => generate('subtasks'), !!ai)}
          />
          {ai?.kind === 'subtasks' && ai.waiting && (
            <SkeletonGroup label="세부 태스크를 만드는 중" className={styles.subtasks}>
              <Skeleton height={56} radius={10} />
              <Skeleton height={56} radius={10} />
              <Skeleton height={56} radius={10} />
            </SkeletonGroup>
          )}
          {subtasks.length > 0 && (
            <ul className={styles.subtasks} aria-labelledby={ids.subtasks}>
              {subtasks.map((s, index) => (
                <li
                  key={s.key}
                  className={[styles.subtask, dragKey === s.key && styles.dragging].filter(Boolean).join(' ')}
                  onDragOver={(event) => onDragOver(event, s.key)}
                  onDrop={(event) => event.preventDefault()}
                >
                  <span
                    className={styles.handle}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setDragImage(event.currentTarget.parentElement!, 0, 0);
                      setDragKey(s.key);
                    }}
                    onDragEnd={() => setDragKey(null)}
                    title="끌어서 순서 바꾸기"
                    aria-hidden
                  >
                    ⋮⋮
                  </span>
                  <div className={styles.subtaskText}>
                    <input
                      id={index === 0 ? `${ids.subtasks}-first` : undefined}
                      ref={(el) => {
                        if (el && focusKey.current === s.key) {
                          focusKey.current = null;
                          el.focus();
                        }
                      }}
                      className={styles.subtaskTitle}
                      value={s.title}
                      onChange={(event) => updateSubtask(s.key, { title: event.target.value })}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                          event.preventDefault();
                          addSubtask();
                        }
                      }}
                      placeholder="세부 태스크"
                      aria-label={`세부 태스크 ${index + 1}`}
                    />
                    <input
                      className={styles.subtaskDetail}
                      value={s.detail}
                      onChange={(event) => updateSubtask(s.key, { detail: event.target.value })}
                      placeholder="설명 (선택)"
                      aria-label={`세부 태스크 ${index + 1} 설명`}
                    />
                  </div>
                  <button
                    type="button"
                    className={styles.remove}
                    onClick={() => editSubtasks((list) => list.filter((item) => item.key !== s.key))}
                    aria-label={`세부 태스크 ${index + 1} 삭제`}
                  >
                    삭제
                  </button>
                </li>
              ))}
            </ul>
          )}
          <FieldError id={`${ids.subtasks}-ai-error`} show={!!aiError.subtasks}>
            {aiError.subtasks}
          </FieldError>
          <button type="button" className={styles.add} onClick={addSubtask} disabled={ai?.kind === 'subtasks'}>
            + 세부 태스크 추가
          </button>
        </div>
      </form>
    </Popup>
  );
}

/**
 * 필드 라벨 오른쪽 AI 생성 버튼 (FieldHeader action). AI 색(그라디언트 배경 · 글자 · 아이콘)을 입혀요.
 * 아이콘은 currentColor라 그라디언트를 못 받아서, 같은 AI 아이콘 모양(mask)에 그라디언트를 채워 그려요.
 */
function aiAction(ariaLabel: string, onClick?: () => void, disabled?: boolean): FieldAction {
  return {
    label: <span className={styles.aiLabel}>생성</span>,
    icon: <span className={styles.aiIcon} style={{ ['--ai-icon' as string]: `url("${aiIconUrl}")` }} aria-hidden />,
    className: styles.aiButton,
    'aria-label': ariaLabel,
    onClick,
    disabled,
  };
}

/** 칸 아래 에러 문구 (FieldFooter). 보일 때만 그려요 */
function FieldError({ id, show, children }: { id: string; show: boolean; children: ReactNode }) {
  return <FieldFooter error={children} errorId={id} hasError={show} descriptionId="" hasDescription={false} />;
}

function MemberAvatar({ name, src }: { name: string; src: string | null }) {
  return <Avatar size="small" initial={name.charAt(0)} src={src ?? undefined} />;
}

export default TaskCreatePopup;
