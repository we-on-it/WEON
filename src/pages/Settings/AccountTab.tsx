import { useState } from 'react';
import { Badge } from '../../components/Badge/Badge';
import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import { Checkbox } from './controls';
import type { SettingsProfile, SettingsProject } from './settingsData';
import styles from './Settings.module.css';

export type AccountTabProps = {
  profile: SettingsProfile;
  /** 탈퇴 안내 문구에 '참여 중인 프로젝트 N개(…)'로 보여줘요 */
  projects: SettingsProject[];
  onLogout?: () => void;
  /** 탈퇴 팝업에서 동의하고 [탈퇴하기]를 눌렀을 때 */
  onWithdraw?: () => void;
};

/** Figma `설정 - 계정` (node 895:18817) + `Popup · 회원 탈퇴` (node 895:19058) */
export function AccountTab({ profile, projects, onLogout, onWithdraw }: AccountTabProps) {
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const active = projects.filter((p) => !p.ended);
  const close = () => {
    setOpen(false);
    setAgreed(false);
  };

  return (
    <section className={[styles.card, styles.cardList].join(' ')} aria-label="계정">
      <h2 className={styles.sectionTitle}>로그인</h2>
      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitleLine}>
            <span className={styles.rowTitle}>로그인 방식</span>
            <Badge type="neutral-weak" size="small">
              {profile.loginMethod}
            </Badge>
          </span>
          <span className={styles.rowDesc}>
            {profile.loginMethod} · {profile.email}
          </span>
        </div>
      </div>
      <div className={styles.divider} aria-hidden />
      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={styles.rowTitle}>로그아웃</span>
          <span className={styles.rowDesc}>이 기기에서 로그아웃해요</span>
        </div>
        <Button variant="neutral-outlined" size="small" onClick={onLogout}>
          로그아웃
        </Button>
      </div>

      <h2 className={[styles.sectionTitle, styles.sectionGap].join(' ')}>계정 삭제</h2>
      <div className={styles.row}>
        <div className={styles.rowText}>
          <span className={[styles.rowTitle, styles.rowTitleCritical].join(' ')}>회원 탈퇴</span>
          <span className={styles.rowDesc}>
            탈퇴하면 참여 중인 모든 프로젝트에서 나가고 계정 정보가 삭제돼요. 작성한 공지·댓글은 ‘탈퇴한 사용자’로 남아요.
          </span>
        </div>
        <Button variant="critical-weak" size="small" onClick={() => setOpen(true)}>
          탈퇴하기
        </Button>
      </div>

      <Popup
        open={open}
        onClose={close}
        className={styles.withdraw}
        actions={
          <>
            <Button variant="neutral-outlined" size="small" onClick={close}>
              취소
            </Button>
            <Button
              variant="critical-solid"
              size="small"
              disabled={!agreed}
              onClick={() => {
                close();
                onWithdraw?.();
              }}
            >
              탈퇴하기
            </Button>
          </>
        }
      >
        <div className={styles.withdrawBody}>
          <header>
            <h2>정말 탈퇴할까요?</h2>
            <p>탈퇴하면 되돌릴 수 없어요. 아래 내용을 확인해 주세요.</p>
          </header>
          <ul className={styles.withdrawList}>
            <li>
              {active.length > 0
                ? `참여 중인 프로젝트 ${active.length}개(${active.map((p) => p.name).join(', ')})에서 모두 나가요`
                : '참여 중인 프로젝트는 없어요'}
            </li>
            <li>내 정보와 알림 설정이 삭제되고, 같은 이메일로 다시 가입하면 새 계정이 돼요</li>
            <li>작성한 공지 · 댓글 · 결과물은 ‘탈퇴한 사용자’로 남아요</li>
          </ul>
          <label className={styles.agree}>
            <Checkbox checked={agreed} onCheckedChange={setAgreed} label="안내 내용을 확인했고, 탈퇴에 동의해요" />
            <span aria-hidden>안내 내용을 확인했고, 탈퇴에 동의해요</span>
          </label>
        </div>
      </Popup>
    </section>
  );
}
