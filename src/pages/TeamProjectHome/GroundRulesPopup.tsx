import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import styles from './GroundRulesPopup.module.css';

/**
 * 그라운드 룰 전체 보기 (홈 카드에는 3개까지만 보여요). 보기 전용이에요.
 * 팀장이면 안내 문구 줄 오른쪽 [수정하기]로 프로젝트 설정 > 그라운드 룰 변경을 열어서 고치거나 지워요.
 */
export function GroundRulesPopup({ rules, onClose, onEdit }: {
  rules: string[];
  onClose: () => void;
  /** 팀장만: 프로젝트 설정의 그라운드 룰 변경 열기 */
  onEdit?: () => void;
}) {
  return <Popup open onClose={onClose} title="그라운드 룰" className={styles.popup} actions={
    <Button variant="neutral-weak" onClick={onClose}>닫기</Button>
  }>
    <div className={styles.head}>
      <p className={styles.description}>프로젝트 생성 시 만든 그라운드 룰이에요</p>
      {onEdit && <Button variant="neutral-ghost" size="small" icon="settings" onClick={onEdit}>수정하기</Button>}
    </div>
    {rules.length ? <ul className={styles.rules}>{rules.map((rule, i) => <li key={i}>{rule}</li>)}</ul>
      : <p className={styles.empty}>아직 정한 그라운드 룰이 없어요.</p>}
  </Popup>;
}
