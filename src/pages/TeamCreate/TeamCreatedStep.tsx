import { useState, type Ref } from 'react';
import { TextInputField } from '../../components/TextInputField/TextInputField';
import { ToastBar } from '../../components/ToastBar/ToastBar';
import { getTeamInitial, type CreatedTeam } from './team';
import styles from './TeamCreatedStep.module.css';
import { track } from '../../lib/analytics';

export type TeamCreatedStepProps = {
  team: CreatedTeam;
  /** "복사하기" 버튼 (단계가 바뀌면 여기로 포커스) */
  copyButtonRef?: Ref<HTMLButtonElement>;
};

const COPY_SUCCESS = '링크를 복사했어요';
const COPY_FAIL = '복사하지 못했어요. 링크를 직접 복사해 주세요';

/**
 * "새 팀 프로젝트" 모달 2단계 (팀 생성 완료) 내용.
 * 팀 프로필 원 + 안내 문구 + 초대 링크(복사하기). 버튼(이전 · 프로젝트 시작하기)은 모달이 Popup actions로 붙여요.
 */
export function TeamCreatedStep({ team, copyButtonRef }: TeamCreatedStepProps) {
  // id가 바뀌면 같은 문구라도 3초를 새로 세요
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const copy = async () => {
    let message = COPY_SUCCESS;
    try {
      if (!navigator.clipboard) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(team.inviteLink);
    } catch {
      message = COPY_FAIL;
    }
    track('team_invite_copy', { success: message === COPY_SUCCESS });
    setToast({ id: Date.now(), message });
  };

  return (
    <div className={styles.body}>
      <div className={styles.summary}>
        {/* 팀 프로필 원 (장식). 공용 Avatar는 48까지라 여기서 100으로 그려요 */}
        <div className={`${styles.profile} ${styles[team.color]}`} aria-hidden>
          {getTeamInitial(team.name)}
        </div>
        <div className={styles.texts}>
          <h3 className={styles.heading}>[{team.name}] 팀을 만들었어요</h3>
          <p className={styles.text}>링크를 단톡방에 공유하면 팀원이 바로 들어와요.</p>
          <p className={styles.text}>팀원이 들어오기 전에 먼저 시작할 수 있어요.</p>
        </div>
      </div>

      <div className={styles.invite}>
        <TextInputField
          label="초대링크"
          value={team.inviteLink}
          readOnly
          // suffix 자리에 같은 글자를 안 보이게 넣어 버튼 폭만큼 오른쪽을 비워 둬요 (링크 글자와 안 겹치게)
          showSuffix
          suffixText={
            <span className={styles.copySpacer} aria-hidden>
              복사하기
            </span>
          }
        />
        {/* 입력칸 오른쪽 안쪽에 겹쳐 놓는 "복사하기" 버튼 */}
        <button
          ref={copyButtonRef}
          type="button"
          className={styles.copy}
          aria-label="초대 링크 복사하기"
          onClick={copy}
        >
          복사하기
        </button>
      </div>

      <ToastBar key={toast?.id} open={toast !== null} message={toast?.message ?? ''} onClose={() => setToast(null)} />
    </div>
  );
}

export default TeamCreatedStep;
