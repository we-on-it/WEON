import type { CSSProperties } from 'react';

/**
 * 팀 accent 색(colors.css --accent-*-{색})으로 칠하는 글자 · 배경.
 * 마일스톤 · 일정 막대처럼 팀 색을 쓰는 곳은 모두 이걸 써요. 색이 없거나 accent 토큰이 없는 값(black)이면 중립 색이에요.
 */
export function accentStyle(color: string | undefined): CSSProperties {
  if (!color || color === 'black') {
    return { color: 'var(--foreground-secondary)', background: 'var(--fill-neutral-weak)' };
  }
  return { color: `var(--accent-foreground-${color})`, background: `var(--accent-background-${color})` };
}
