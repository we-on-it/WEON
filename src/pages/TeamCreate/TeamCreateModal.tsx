import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { DateField } from './DateField';
import { isBeforeDay } from './dateUtils';
import { MemberStepper } from './MemberStepper';
import { TeamColorPicker, type TeamColor } from './TeamColorPicker';
import styles from './TeamCreateModal.module.css';

/** [다음]을 누르면 넘기는 1단계 값 */
export type TeamCreateValues = {
  /** 프로젝트 이름 (앞뒤 공백 제거) */
  name: string;
  /** 수업/소속 (앞뒤 공백 제거) */
  course: string;
  startDate: Date;
  endDate: Date;
  memberCount: number;
  color: TeamColor;
};

/** 입력 중인 값 (아직 비어 있을 수 있어요) */
export type TeamCreateDraft = {
  name: string;
  course: string;
  startDate: Date | null;
  endDate: Date | null;
  memberCount: number;
  color: TeamColor | null;
};

export type TeamCreateModalProps = {
  open: boolean;
  /** [취소] · 닫기 버튼 · Esc */
  onClose: () => void;
  /** [다음]. 필수가 다 채워졌을 때만 눌려요 */
  onNext: (values: TeamCreateValues) => void;
  /** 처음 값 (스토리·다시 열기용). 열 때마다 이 값으로 시작해요 */
  initialValues?: Partial<TeamCreateDraft>;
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
 * "새 팀 프로젝트" 만들기 모달 1단계 (팀 정보 입력).
 * 이름 · 수업/소속 · 시작일 · 최종 마감일 · 인원 수 · 팀 색을 받고, 필수가 다 채워지면 [다음]이 켜져요.
 */
export function TeamCreateModal({ open, ...rest }: TeamCreateModalProps) {
  // 닫혔다 다시 열면 처음 값부터 (안쪽을 새로 마운트)
  return open ? <TeamCreateForm {...rest} /> : null;
}

function TeamCreateForm({
  onClose,
  onNext,
  initialValues,
  today,
  defaultEndDateOpen = false,
}: Omit<TeamCreateModalProps, 'open'>) {
  const [draft, setDraft] = useState<TeamCreateDraft>(() => ({
    ...EMPTY_DRAFT,
    ...initialValues,
  }));
  const set = <K extends keyof TeamCreateDraft>(key: K, value: TeamCreateDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const values = toValues(draft);

  const changeStartDate = (startDate: Date) =>
    setDraft((d) => ({
      ...d,
      startDate,
      // 시작일을 마감일보다 뒤로 바꾸면 마감일을 비워요
      endDate: d.endDate && isBeforeDay(d.endDate, startDate) ? null : d.endDate,
    }));

  return (
    <Popup
      open
      onClose={onClose}
      title="새 팀 프로젝트"
      closeOnDimClick={false}
      actions={
        <>
          <Button variant="neutral-weak" onClick={onClose}>
            취소
          </Button>
          <Button variant="neutral-solid" disabled={!values} onClick={() => values && onNext(values)}>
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
          <MemberStepper
            label="인원 수"
            indicator="required"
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
