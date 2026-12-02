import { Button } from '../../components/Button/Button';
import { Popup } from '../../components/Popup/Popup';
import row from '../ProjectStart/GroundRuleList.module.css';
import styles from './GroundRulesPopup.module.css';

/**
 * 그라운드 룰 전체 보기 (홈 카드에는 3개까지만 보여요). 보기 전용이에요.
 * 팀장이면 [수정하기]로 프로젝트 설정 > 그라운드 룰 변경을 열어서 고치거나 지워요.
 */
export function GroundRulesPopup({ rules, onClose, onEdit }: {
  rules: string[];
  onClose: () => void;
  /** 팀장만: 프로젝트 설정의 그라운드 룰 변경 열기 */
  onEdit?: () => void;
}) {
  return <Popup open onClose={onClose} title="그라운드 룰" className={styles.popup} actions={<>
    <Button variant="neutral-weak" onClick={onClose}>닫기</Button>
    {onEdit && <Button variant="neutral-solid" icon="settings" onClick={onEdit}>수정하기</Button>}
  </>}>
    <p className={styles.description}>프로젝트 생성 시 만든 그라운드 룰이에요</p>
    {rules.length ? <ul className={row.items}>{rules.map((rule, i) => (
      <li key={i}><div className={row.item} style={{ cursor: 'default' }}><span className={row.sentence}>{rule}</span></div></li>
    ))}</ul> : <p>아직 정한 그라운드 룰이 없어요.</p>}
  </Popup>;
}
