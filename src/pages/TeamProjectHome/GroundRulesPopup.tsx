import { useState } from 'react';
import { Button } from '../../components/Button/Button';
import { CheckboxIcon } from '../../components/Dropdown/Dropdown';
import { Popup } from '../../components/Popup/Popup';
import row from '../ProjectStart/GroundRuleList.module.css';
import styles from './GroundRulesPopup.module.css';

export function GroundRulesPopup({ rules, onClose, onDelete }: {
  rules: string[];
  onClose: () => void;
  onDelete?: (indices: number[]) => boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  function remove() {
    if (!onDelete || !selected.length) return;
    if (onDelete(selected)) onClose();
    else setFailed(true);
  }
  return <Popup open onClose={onClose} title="그라운드 룰" className={styles.popup} actions={<>
    <Button variant="neutral-weak" onClick={onClose}>{onDelete ? '취소' : '닫기'}</Button>
    {onDelete && <Button variant="critical-solid" disabled={!selected.length} onClick={remove}>삭제 하기</Button>}
  </>}>
    <p className={styles.description}>프로젝트 생성 시 만든 그라운드 룰이에요</p>
    {rules.length ? <ul className={row.items}>{rules.map((rule, i) => {
      const checked = selected.includes(i);
      return <li key={i}>{onDelete ? <label className={[row.item, checked && row.checked].filter(Boolean).join(' ')}>
        <input className={row.input} type="checkbox" checked={checked}
          onChange={e => { const add = e.target.checked; setSelected(prev => add ? [...prev, i] : prev.filter(index => index !== i)); }} />
        <CheckboxIcon checked={checked} size={20} className={row.box} />
        <span className={row.sentence}>{rule}</span>
      </label> : <div className={row.item} style={{ cursor: 'default' }}><span className={row.sentence}>{rule}</span></div>}</li>;
    })}</ul> : <p>아직 정한 그라운드 룰이 없어요.</p>}
    {failed && <p role="alert">변경 사항을 저장하지 못했어요. 팝업을 다시 열고 시도해 주세요.</p>}
  </Popup>;
}
