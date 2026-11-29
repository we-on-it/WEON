import { Badge } from '../../components/Badge/Badge';
import { getTeam } from '../../mocks/queries';
import type { ID } from '../../mocks/types';

/** 팀 이름 배지 (large). 색은 팀 accent 그대로 (`team-{accent}`). 개인 태스크는 회색 ‘개인’ */
export function TeamBadge({ teamId }: { teamId: ID | null }) {
  const team = teamId ? getTeam(teamId) : undefined;
  return (
    <Badge size="large" type={team ? `team-${team.accent}` : 'neutral-weak'}>
      {team?.name ?? '개인'}
    </Badge>
  );
}

export default TeamBadge;
