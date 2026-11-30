import logoMark from '../../assets/logo-mark.svg?raw';
import styles from './ProfileSelect.module.css';

export type ProfileOption = {
  email: string;
  name: string;
  /** 이름 아래 한 줄 (예: 'MIDU 팀장') */
  role: string;
  avatarUrl: string | null;
};

export type ProfileSelectProps = {
  profiles: ProfileOption[];
  onSelect: (email: string) => void;
};

/**
 * 시연용 시작 화면: 로그인 대신 MIDU 4명 중 누구로 들어갈지 골라요.
 * 고른 사람은 이 브라우저에 기억돼서 다음부터는 바로 들어가요 (설정 > 계정 > 로그아웃으로 다시 고르기).
 * 피그마 시안이 없는 화면이라 기존 토큰 · 카드 모양으로 만들었어요.
 */
export function ProfileSelect({ profiles, onSelect }: ProfileSelectProps) {
  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <span className={styles.logo} aria-hidden dangerouslySetInnerHTML={{ __html: logoMark }} />
        <h1 className={styles.title}>누구로 들어갈까요?</h1>
        <p className={styles.subtitle}>MIDU 팀원 중 한 명을 골라 WEON을 시작해요</p>
        <ul className={styles.list}>
          {profiles.map((p) => (
            <li key={p.email}>
              <button type="button" className={styles.card} onClick={() => onSelect(p.email)}>
                <span className={styles.photo}>
                  {p.avatarUrl ? <img src={p.avatarUrl} alt="" /> : <span className={styles.initial}>{p.name[0]}</span>}
                </span>
                <span className={styles.name}>{p.name}</span>
                <span className={styles.role}>{p.role}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
