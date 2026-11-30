import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../components/Icon/Icon';
import { Popup } from '../../components/Popup/Popup';
import styles from './ScheduleDeletePopup.module.css';

/** 연결된 태스크는 5개까지 보여주고 나머지는 '외 N개' */
const MAX_LINES = 5;

export type ScheduleDeletePopupProps = {
  /** 팝업 제목에 넣을 이름 (마일스톤은 "유형/이름") */
  name: string;
  kind: 'event' | 'milestone';
  /**
   * 마일스톤에 연결된 태스크 ("태스크 이름 · 담당자"). 있으면 '삭제할 수 없어요' 팝업이 돼요
   * (태스크는 꼭 마일스톤 하나에 속해요)
   */
  blockedBy?: string[];
  onClose: () => void;
  /** [삭제하기]. 실패하면 Promise를 실패시켜 주세요 (팝업에 알려요). 성공하면 팝업을 닫아요 */
  onConfirm: () => Promise<void>;
};

/**
 * Figma `Calendar / Milestone Delete` (1179:44728 삭제 확인 · 1179:44729 삭제 불가).
 * 일정 삭제 확인도 같은 모양을 써요 (Figma에 일정 삭제 화면이 따로 없어서)
 */
export function ScheduleDeletePopup({ name, kind, blockedBy = [], onClose, onConfirm }: ScheduleDeletePopupProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const kindName = kind === 'milestone' ? '마일스톤' : '일정';

  if (blockedBy.length) {
    return (
      <Popup
        open
        className={styles.popup}
        title={
          <span className={styles.warnTitle}>
            <Icon name="alert-triangle" fill size={24} className={styles.warn} />
            태스크가 연결된 마일스톤은 삭제할 수 없어요
          </span>
        }
        onClose={onClose}
        actions={<Button onClick={onClose}>확인</Button>}
      >
        <p className={styles.desc}>아래 태스크의 마일스톤을 바꾸거나 연결을 해제한 뒤 다시 시도해 주세요.</p>
        <ul className={styles.tasks}>
          {blockedBy.slice(0, MAX_LINES).map((line, i) => (
            <li key={i}>{line}</li>
          ))}
          {blockedBy.length > MAX_LINES && <li className={styles.more}>외 {blockedBy.length - MAX_LINES}개</li>}
        </ul>
      </Popup>
    );
  }

  return (
    <Popup
      open
      className={styles.popup}
      title={`‘${name}’ ${kindName}을 삭제할까요?`}
      onClose={onClose}
      actions={
        <>
          <Button variant="neutral-weak" onClick={onClose} disabled={deleting}>
            취소
          </Button>
          <Button
            variant="critical-weak"
            disabled={deleting}
            onClick={async () => {
              setDeleting(true);
              setError('');
              try {
                await onConfirm();
                onClose();
              } catch {
                setError(`${kindName}을 삭제하지 못했어요. 다시 시도해 주세요.`);
                setDeleting(false);
              }
            }}
          >
            삭제하기
          </Button>
        </>
      }
    >
      <p className={styles.desc}>
        삭제하면 {kind === 'milestone' ? '타임라인과 ' : ''}팀원 캘린더에서 사라져요.
        <br />이 작업은 되돌릴 수 없어요.
      </p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </Popup>
  );
}

export default ScheduleDeletePopup;
