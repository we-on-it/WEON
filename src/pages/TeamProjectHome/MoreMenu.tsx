import type { ReactNode } from 'react';
import { DropdownMenu, MenuItem } from '../../components/Dropdown/Dropdown';
import { Icon } from '../../components/Icon/Icon';
import styles from './TeamProjectHome.module.css';

export function MoreMenu({ label, align = 'start', children }: {
  label: string; align?: 'start' | 'end'; children: ReactNode;
}) {
  return <DropdownMenu align={align} sideOffset={12} className={styles.moreMenu} trigger={
    <button type="button" className={styles.iconButton} aria-label={label + ' 더보기'}><Icon name="more" /></button>
  }>{children}</DropdownMenu>;
}

export function TaskMoreMenu({ title, onEdit, onDelete }: { title: string; onEdit: () => void; onDelete: () => void }) {
  return <MoreMenu label={title} align="end">
    <MenuItem label="수정하기" onSelect={onEdit} />
    <MenuItem label="삭제하기" onSelect={onDelete} />
  </MoreMenu>;
}
