import { useEffect, useRef, useState } from 'react';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from 'react';
import logoMark from '../../assets/logo-mark.svg?raw';
import { Button } from '../Button/Button';
import { DropdownMenu, MenuItem } from '../Dropdown/Dropdown';
import { Icon } from '../Icon/Icon';
import { Skeleton } from '../Skeleton/Skeleton';
import type { FillableIconName } from '../Icon/icons';
import styles from './Sidebar.module.css';

export const SIDEBAR_MENUS = ['home', 'my-tasks', 'team-project', 'notifications', 'settings'] as const;
/** 프로젝트 색 = 팀 accent (colors.css --accent-*-{색}). black은 "전체"처럼 색이 없는 항목 */
export const PROJECT_COLORS = ['teal', 'orange', 'purple', 'pink', 'black'] as const;

export type SidebarMenu = (typeof SIDEBAR_MENUS)[number];
export type SidebarProjectColor = (typeof PROJECT_COLORS)[number];

/** 메뉴별 아이콘·라벨 (Figma Sidebar 기준) */
const MENU: Record<SidebarMenu, { icon: FillableIconName; label: string }> = {
  home: { icon: 'home', label: '홈' },
  'my-tasks': { icon: 'user', label: '나의 태스크' },
  'team-project': { icon: 'users', label: '팀 프로젝트' },
  notifications: { icon: 'bell', label: '알림' },
  settings: { icon: 'settings', label: '설정' },
};

/** 팀 프로젝트 목록 맨 위 "전체" 항목의 id */
export const ALL_PROJECTS_ID = 'all';

/* ── 공통: href가 있으면 링크, 없으면 버튼 ───────────────── */

type ItemElementProps =
  | ({ href: string } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'color'>)
  | ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'color'>);

function ItemElement({
  selected,
  className,
  children,
  ...rest
}: ItemElementProps & { selected: boolean; className: string; children: ReactNode }) {
  const current = selected ? { 'aria-current': 'page' as const } : {};
  if (rest.href !== undefined) {
    return (
      <a className={className} {...current} {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}>
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      className={className}
      {...current}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}

/* ── Sidebar/MenuItem ──────────────────────────────────── */

export type SidebarMenuItemProps = ItemElementProps & {
  /** Figma `icon`. 채움(fill) 버전으로 그려요 */
  icon: FillableIconName;
  /** Figma `label` */
  label: ReactNode;
  /** Figma `selected`. 현재 보고 있는 메뉴면 true (aria-current="page") */
  selected?: boolean;
  /**
   * Figma `projectCreate`. 항목 배경 안 오른쪽 + 버튼(기존 Button neutral-ghost · xsmall · icon-only)을 눌렀을 때.
   * 주면 버튼이 생기고, 항목에 마우스를 올리거나 키보드로 들어왔을 때만 보여요 (안 보일 때도 자리는 유지)
   */
  onProjectCreate?: () => void;
};

/**
 * Figma `Sidebar/MenuItem` (node 910:1796).
 * hover·press 상태는 CSS(:hover / :active)로 처리합니다.
 * + 버튼이 있으면 버튼 안에 버튼을 넣을 수 없어서, 바깥 틀이 배경(필)을 맡고 안에 메뉴 버튼과 + 버튼을 나란히 둬요.
 */
export function SidebarMenuItem({
  icon,
  label,
  selected = false,
  onProjectCreate,
  className,
  ...rest
}: SidebarMenuItemProps) {
  const classes = [styles.item, selected && styles.selected, className].filter(Boolean).join(' ');
  if (onProjectCreate) {
    return (
      <div className={classes}>
        <ItemElement className={styles.itemMain} selected={selected} {...rest}>
          <Icon name={icon} fill size={24} className={styles.icon} />
          <span className={styles.label}>{label}</span>
        </ItemElement>
        <Button
          variant="neutral-ghost"
          size="xsmall"
          icon="plus"
          aria-label="새 팀 프로젝트 만들기"
          className={styles.projectCreate}
          onClick={onProjectCreate}
        />
      </div>
    );
  }
  return (
    <ItemElement className={classes} selected={selected} {...rest}>
      <Icon name={icon} fill size={24} className={styles.icon} />
      <span className={styles.label}>{label}</span>
    </ItemElement>
  );
}

/* ── Sidebar/ProjectItem ───────────────────────────────── */

export type SidebarProjectItemProps = ItemElementProps & {
  /** Figma `label`. 프로젝트 이름 */
  label: ReactNode;
  /** Figma `color`. 팀 accent 색 (기본 black = 색 없음). 선택됐을 때 이름 · 화살표가 이 색이에요 */
  color?: SidebarProjectColor;
  /** Figma `selected`. 선택된 프로젝트는 화살표가 보이고 글자가 팀 색으로 진해져요 (aria-current="page") */
  selected?: boolean;
  /** 접힌 레일(1024~1279)에서 보여줄 짧은 이름. 없으면 이름 첫 글자 */
  initial?: string;
};

/**
 * Figma `Sidebar/ProjectItem` (node 910:1797).
 * 선택 안 된 항목은 회색 글자에 회색 hover·press,
 * 선택된 항목은 팀 색 글자(색 없으면 primary)에 흰색 계열 배경(white · white-hover · white-pressed)이에요.
 */
export function SidebarProjectItem({
  label,
  color = 'black',
  selected = false,
  initial,
  className,
  ...rest
}: SidebarProjectItemProps) {
  const classes = [styles.item, styles.project, styles[color], selected && styles.selected, className]
    .filter(Boolean)
    .join(' ');
  return (
    <ItemElement className={classes} selected={selected} {...rest}>
      <span className={styles.leading}>
        <Icon name="chevron-right" size={24} className={styles.chevron} />
      </span>
      <span className={styles.label}>{label}</span>
      {/* 접힌 레일(1024~1279)에서만 보이는 첫 글자 */}
      {(initial ?? (typeof label === 'string' ? label.charAt(0) : null)) && (
        <span className={styles.projectInitial} aria-hidden>
          {initial ?? (label as string).charAt(0)}
        </span>
      )}
    </ItemElement>
  );
}

/* ── Sidebar ───────────────────────────────────────────── */

export type SidebarProject = {
  id: string;
  name: string;
  /** 팀 accent 색 (없으면 색 없음) */
  color?: SidebarProjectColor;
};

export type SidebarProps = Omit<HTMLAttributes<HTMLElement>, 'children'> & {
  ref?: Ref<HTMLElement>;
  /** 현재 메뉴 */
  activeMenu?: SidebarMenu;
  /** 팀 프로젝트 아래에 보여줄 프로젝트 목록 ("전체"는 자동으로 맨 위에 붙어요) */
  projects?: SidebarProject[];
  /** 선택된 프로젝트 id. "전체"는 ALL_PROJECTS_ID */
  activeProjectId?: string | null;
  /** 하단 프로필 이름 (Figma `userName`) */
  userName: string;
  /**
   * 하단 프로필 이미지 자리. Figma에서는 `Avatar` (size=medium, 32) 인스턴스예요.
   * Avatar 컴포넌트를 넣어 주세요 (Sidebar가 직접 그리지 않아요)
   */
  avatar?: ReactNode;
  onMenuSelect?: (menu: SidebarMenu) => void;
  onProjectSelect?: (projectId: string) => void;
  /**
   * 팀 프로젝트 메뉴의 + 버튼(새 팀 만들기)을 눌렀을 때. Figma에서는 Sidebar/MenuItem의 `projectCreate`.
   * 주면 버튼이 생기고, 그 메뉴에 마우스를 올리거나 키보드로 들어왔을 때만 보여요. 안 주면 버튼이 없어요
   */
  onProjectCreate?: () => void;
  /** 프로필 옆 더보기(⋯) 버튼. 주면 메뉴 대신 이 함수만 불려요 (예전 방식) */
  onUserMenuClick?: () => void;
  /**
   * ⋯ 메뉴의 '내 정보'를 눌렀을 때. 생략하면 설정 › 내 정보(/settings/?tab=profile)로 이동해요.
   * weonit.kr은 사이트 맨 앞(/)에 올라가 있어서 어느 화면에서든 같은 주소를 써요
   */
  onOpenProfile?: () => void;
  /** 데이터를 불러오는 중. 프로젝트 목록과 하단 프로필을 스켈레톤으로 그려요 (메뉴는 그대로) */
  loading?: boolean;
};

/**
 * Figma `Sidebar` (node 596:26360).
 * 메뉴·프로젝트 항목은 SidebarMenuItem / SidebarProjectItem으로 그립니다.
 */
export function Sidebar({
  activeMenu,
  projects = [],
  activeProjectId = null,
  userName,
  avatar,
  onMenuSelect,
  onProjectSelect,
  onProjectCreate,
  onUserMenuClick,
  onOpenProfile = () => window.location.assign('/settings/?tab=profile'),
  loading = false,
  className,
  ...rest
}: SidebarProps) {
  const menuItem = (menu: SidebarMenu, onCreate?: () => void) => (
    <SidebarMenuItem
      key={menu}
      icon={MENU[menu].icon}
      label={MENU[menu].label}
      selected={activeMenu === menu}
      onClick={() => onMenuSelect?.(menu)}
      onProjectCreate={onCreate}
    />
  );

  const projectItems: SidebarProject[] = [{ id: ALL_PROJECTS_ID, name: '전체' }, ...projects];

  /* 팀이 많아 목록이 넘치면 목록 안에서 스크롤돼요. 아래에 더 있으면 디바이더 위로 그라데이션을 깔아요 */
  const projectsRef = useRef<HTMLUListElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const updateMoreBelow = () => {
    const el = projectsRef.current;
    if (el) setMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 1);
  };
  useEffect(() => {
    const el = projectsRef.current;
    if (!el) return;
    updateMoreBelow();
    const ro = new ResizeObserver(updateMoreBelow);
    ro.observe(el);
    return () => ro.disconnect();
  }, [projectItems.length, loading]);

  return (
    <nav aria-label="사이드바" className={[styles.sidebar, className].filter(Boolean).join(' ')} {...rest}>
      <div className={styles.logo} aria-label="WEON" role="img" dangerouslySetInnerHTML={{ __html: logoMark }} />

      <div className={styles.body}>
        <ul className={styles.menu}>
          <li>{menuItem('home')}</li>
          <li>{menuItem('my-tasks')}</li>
          <li className={styles.projectGroup}>
            {menuItem('team-project', onProjectCreate)}
            <ul
              ref={projectsRef}
              className={styles.projects}
              aria-label="팀 프로젝트"
              data-more-below={moreBelow || undefined}
              onScroll={updateMoreBelow}
            >
              {loading
                ? [120, 96, 140].map((w) => (
                    <li key={w} className={styles.skeletonItem}>
                      <Skeleton width={w} height={18} />
                    </li>
                  ))
                : projectItems.map((p) => (
                    <li key={p.id}>
                      <SidebarProjectItem
                        label={p.name}
                        color={p.color}
                        selected={activeProjectId === p.id}
                        initial={p.id === ALL_PROJECTS_ID ? 'All' : undefined}
                        onClick={() => onProjectSelect?.(p.id)}
                      />
                    </li>
                  ))}
            </ul>
          </li>
          <li className={styles.divider} role="separator" />
          <li>{menuItem('notifications')}</li>
          <li>{menuItem('settings')}</li>
        </ul>

        <div className={styles.profile}>
          <div className={styles.user}>
            {loading ? (
              <>
                <Skeleton width={32} circle />
                <Skeleton width={72} height={18} />
              </>
            ) : (
              <>
                {avatar}
                <span className={styles.userName}>{userName}</span>
              </>
            )}
          </div>
          {onUserMenuClick ? (
            <button type="button" className={styles.more} aria-label="계정 메뉴" onClick={onUserMenuClick}>
              <Icon name="more" size={24} />
            </button>
          ) : (
            <DropdownMenu
              align="end"
              width={180}
              trigger={
                <button type="button" className={styles.more} aria-label="계정 메뉴">
                  <Icon name="more" size={24} />
                </button>
              }
            >
              <MenuItem label="내 정보" onSelect={() => onOpenProfile()} />
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* ── 좁은 화면 (1024 미만) 전용. 데스크톱에서는 CSS로 숨겨요 ──
       * 팀 프로젝트 화면: 위쪽에 팀 전환 탭 (전체 · 팀들 · +)
       * 모든 화면: 아래 앱 바 (메뉴 5개) */}
      {activeMenu === 'team-project' && (
        <div className={styles.projectBar} role="group" aria-label="팀 프로젝트 전환">
          {loading
            ? [56, 72, 64].map((w) => <Skeleton key={w} width={w} height={32} />)
            : projectItems.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={[styles.projectTab, styles[p.color ?? 'black']].join(' ')}
                  aria-current={activeProjectId === p.id ? 'page' : undefined}
                  onClick={() => onProjectSelect?.(p.id)}
                >
                  {p.name}
                </button>
              ))}
          {onProjectCreate && (
            <Button
              variant="neutral-ghost"
              size="small"
              icon="plus"
              aria-label="새 팀 프로젝트 만들기"
              className={styles.projectBarCreate}
              onClick={onProjectCreate}
            />
          )}
        </div>
      )}
      <ul className={styles.appBar} aria-label="메뉴">
        {SIDEBAR_MENUS.map((menu) => (
          <li key={menu}>
            <button
              type="button"
              className={styles.appBarItem}
              aria-label={MENU[menu].label}
              title={MENU[menu].label}
              aria-current={activeMenu === menu ? 'page' : undefined}
              onClick={() => onMenuSelect?.(menu)}
            >
              <Icon name={MENU[menu].icon} fill={activeMenu === menu} size={24} />
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default Sidebar;
