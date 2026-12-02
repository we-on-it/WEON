import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { Stepper } from '../../components/Stepper/Stepper';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { DateField } from '../../components/DateField/DateField';
import { isBeforeDay } from '../../components/DateField/dateUtils';
import {
  createMockTeam,
  updateMockTeam,
  type CreateTeam,
  type CreatedTeam,
  type TeamCreateValues,
  type UpdateTeam,
} from './team';
import { TeamColorPicker, type TeamColor } from './TeamColorPicker';
import { TeamCreatedStep } from './TeamCreatedStep';
import styles from './TeamCreateModal.module.css';
import { track } from '../../lib/analytics';

export type { CreateTeam, CreatedTeam, TeamCreateValues, UpdateTeam } from './team';

/** 입력 중인 값 (아직 비어 있을 수 있어요) */
export type TeamCreateDraft = {
  name: string;
  course: string;
  startDate: Date | null;
  endDate: Date | null;
  memberCount: number;
  color: TeamColor | null;
};

/** 'info' 1단계 팀 정보 입력 · 'created' 2단계 팀 생성 완료 */
export type TeamCreateStep = 'info' | 'created';

export type TeamCreateModalProps = {
  open: boolean;
  /**
   * 닫기 ([취소] · X · Esc). 팀을 만들기 전에 닫으면 team 없이,
   * 한 번이라도 [다음]을 눌러 팀을 만들었으면 그 team과 함께 불려요
   */
  onClose: (team?: CreatedTeam) => void;
  /** 2단계 [프로젝트 시작하기]. 다음 단계(마일스톤 · 그라운드룰) 이동은 부모가 해요 */
  onStart: (team: CreatedTeam) => void;
  /** 팀 만들기 (기본 목 데이터: 새 id · 초대 링크). 화면은 DB 저장(createTeamInDb), 스토리는 링크를 고정하려고 바꿔 끼워요 */
  createTeam?: CreateTeam;
  /** 이미 만든 팀 고치기 (기본 목 데이터: 아무것도 안 함). 화면은 DB 저장(updateTeamInDb) */
  updateTeam?: UpdateTeam;
  /** 처음 값 (스토리·다시 열기용). 열 때마다 이 값으로 시작해요 */
  initialValues?: Partial<TeamCreateDraft>;
  /** 이미 만든 팀 (리뷰용: 2단계부터 보여줄 때). 주면 initialValues 대신 이 값으로 채워요 */
  initialTeam?: CreatedTeam;
  /** 처음 단계 (기본 info). created는 initialTeam이 있어야 해요 */
  initialStep?: TeamCreateStep;
  /** 오늘. 날짜칸이 비었을 때 보여줄 날짜와 달력 처음 달 (스토리 고정용, 기본 진짜 오늘) */
  today?: Date;
  /** 처음부터 최종 마감일 달력을 연 상태로 (리뷰용 스토리) */
  defaultEndDateOpen?: boolean;
};

const EMPTY_DRAFT: TeamCreateDraft = {
  name: '',
  course: '',
  startDate: null,
  endDate: null,
  memberCount: 1,
  color: null,
};

/**
 * "새 팀 프로젝트" 만들기 모달.
 * 1단계(팀 정보 입력)에서 [다음]을 누르면 팀을 만들고, 같은 Popup 안에서 2단계(팀 생성 완료 · 초대 링크)로 내용만 바꿔요.
 * 2단계 [이전]으로 돌아가 고치고 다시 [다음]을 누르면 새로 만들지 않고 같은 팀(id · 초대 링크 유지)의 정보만 고쳐요.
 */
export function TeamCreateModal({ open, ...rest }: TeamCreateModalProps) {
  // 닫혔다 다시 열면 처음부터 (안쪽을 새로 마운트)
  return open ? <TeamCreateFlow {...rest} /> : null;
}

function TeamCreateFlow({
  onClose,
  onStart,
  createTeam = createMockTeam,
  updateTeam = updateMockTeam,
  initialValues,
  initialTeam,
  initialStep = 'info',
  today,
  defaultEndDateOpen = false,
}: Omit<TeamCreateModalProps, 'open'>) {
  const [draft, setDraft] = useState<TeamCreateDraft>(() => ({
    ...EMPTY_DRAFT,
    ...(initialTeam ?? initialValues),
  }));
  const [team, setTeam] = useState<CreatedTeam | null>(initialTeam ?? null);
  const [step, setStep] = useState<TeamCreateStep>(initialTeam ? initialStep : 'info');
  /** 저장 중이면 [다음]을 막아 두 번 만들지 않게 */
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ── 단계가 바뀌면 새 단계의 첫 요소로 포커스 (처음 열 때는 Popup이 패널에 포커스) ── */
  const nameInputRef = useRef<HTMLInputElement>(null);
  const copyButtonRef = useRef<HTMLButtonElement>(null);
  const prevStepRef = useRef(step);
  useEffect(() => {
    if (prevStepRef.current === step) return;
    prevStepRef.current = step;
    (step === 'info' ? nameInputRef : copyButtonRef).current?.focus();
  }, [step]);

  const set = <K extends keyof TeamCreateDraft>(key: K, value: TeamCreateDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  // GA: 열었을 때. 닫을 때 어느 단계였는지와 비교해 이탈 지점을 봐요
  useEffect(() => {
    track('team_create_open');
    // 열 때 한 번만
  }, []);

  const values = toValues(draft);
  // 처음 연 상태에서 바꾼 게 없으면 dim을 눌러도 바로 닫혀요
  const snapshot = JSON.stringify(draft);
  const [initialSnapshot] = useState(snapshot);

  const changeStartDate = (startDate: Date) =>
    setDraft((d) => ({
      ...d,
      startDate,
      // 시작일을 마감일보다 뒤로 바꾸면 마감일을 비워요
      endDate: d.endDate && isBeforeDay(d.endDate, startDate) ? null : d.endDate,
    }));

  const next = async () => {
    if (!values || saving) return;
    setSaving(true);
    try {
      // 이미 만든 팀이면 정보만 고쳐요 (id · 초대 링크는 그대로, 이미 공유한 링크가 깨지지 않게)
      let saved: CreatedTeam;
      if (team) {
        saved = { ...team, ...values };
        await updateTeam(saved);
      } else {
        saved = await createTeam(values);
      }
      // 팀 이름 · 과목명은 보내지 않고 인원 · 기간만
      track('team_create_complete', {
        edit: !!team,
        member_count: values.memberCount,
        period_days: Math.round((values.endDate.getTime() - values.startDate.getTime()) / 86_400_000) + 1,
      });
      setTeam(saved);
      setStep('created');
    } catch (e) {
      console.error('[WEON] 팀을 저장하지 못했어요.', e);
      setError(team ? '팀 정보를 고치지 못했어요. 잠시 후 다시 시도해 주세요' : '팀을 만들지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    track('team_create_close', { step, created: !!team });
    onClose(team ?? undefined);
  };

  const start = (created: CreatedTeam) => {
    track('team_create_start_project');
    onStart(created);
  };

  if (step === 'created' && team) {
    return (
      <Popup
        open
        onClose={close}
        title="새 팀 프로젝트"
        actions={
          <>
            <Button variant="neutral-weak" onClick={() => setStep('info')}>
              이전
            </Button>
            <Button variant="neutral-solid" onClick={() => start(team)}>
              프로젝트 시작하기
            </Button>
          </>
        }
      >
        <TeamCreatedStep team={team} copyButtonRef={copyButtonRef} />
      </Popup>
    );
  }

  return (
    <Popup
      open
      onClose={close}
      title="새 팀 프로젝트"
      closeOnDimClick={snapshot === initialSnapshot}
      actions={
        <>
          <Button variant="neutral-weak" onClick={close}>
            취소
          </Button>
          <Button variant="neutral-solid" disabled={!values || saving} onClick={next}>
            다음
          </Button>
        </>
      }
    >
      <div className={styles.body}>
        <div className={styles.intro}>
          <h3 className={styles.heading}>어떤 팀 프로젝트인가요?</h3>
          <p className={styles.subheading}>팀을 만들면 초대 링크가 생겨요. 단계와 규칙은 다음에 함께 정해요</p>
        </div>

        <TextInputField
          ref={nameInputRef}
          label="프로젝트 이름"
          indicator="required"
          placeholder="프로젝트 이름을 써주세요"
          value={draft.name}
          onChange={(e) => set('name', e.target.value)}
        />
        <TextInputField
          label="수업/소속"
          indicator="required"
          placeholder="UI프로젝트 (3-2)"
          value={draft.course}
          onChange={(e) => set('course', e.target.value)}
        />

        <div className={styles.row}>
          <DateField
            label="시작일"
            indicator="required"
            value={draft.startDate}
            onChange={changeStartDate}
            today={today}
          />
          <DateField
            label="최종 마감일"
            indicator="required"
            value={draft.endDate}
            onChange={(d) => set('endDate', d)}
            minDate={draft.startDate}
            today={today}
            defaultOpen={defaultEndDateOpen}
          />
        </div>

        <div className={styles.row}>
          <Stepper
            label="인원 수"
            indicator="required"
            unit="명"
            min={1}
            max={10}
            decreaseLabel="인원 줄이기"
            increaseLabel="인원 늘리기"
            value={draft.memberCount}
            onChange={(n) => set('memberCount', n)}
          />
          <TeamColorPicker
            label="팀 색상"
            indicator="required"
            value={draft.color}
            onChange={(c) => set('color', c)}
            description="팀 색상은 개별 설정으로 팀원별로 다르게 보입니다."
          />
        </div>
      </div>
      <ToastBar open={error !== null} message={error ?? ''} onClose={() => setError(null)} />
    </Popup>
  );
}

/** 필수가 다 채워졌으면 넘길 값, 아니면 null (인원 수는 항상 값이 있어요) */
function toValues(d: TeamCreateDraft): TeamCreateValues | null {
  const name = d.name.trim();
  const course = d.course.trim();
  if (!name || !course || !d.startDate || !d.endDate || !d.color) return null;
  return {
    name,
    course,
    startDate: d.startDate,
    endDate: d.endDate,
    memberCount: d.memberCount,
    color: d.color,
  };
}

export default TeamCreateModal;
