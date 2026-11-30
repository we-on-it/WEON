import { Button } from '../../components/Button/Button';
import styles from './PageLoadError.module.css';

/**
 * 화면 파일을 불러오지 못했을 때(새로고침을 한 번 해 봐도 안 될 때) 스켈레톤 대신 보여 주는 안내.
 * 피그마 시안 없이 기존 토큰으로 만든 화면이에요.
 */
export function PageLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <main className={styles.page}>
      <div className={styles.inner} role="alert">
        <h1 className={styles.title}>화면을 불러오지 못했어요</h1>
        <p className={styles.description}>인터넷 연결을 확인하고 다시 시도해 주세요.</p>
        <Button className={styles.button} variant="brand-solid" size="medium" onClick={onRetry}>
          다시 시도
        </Button>
      </div>
    </main>
  );
}
