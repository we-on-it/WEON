import { Badge, type BadgeType } from '../../components/Badge/Badge';
import { getTeam } from '../../mocks/queries';
import type { ID, TeamAccent } from '../../mocks/types';

/** 팀 accent → Badge 팀 타입. Badge에 purple 팀 타입이 없어서 purple은 회색으로 보여요 */
export const TEAM_BADGE: Record<TeamAccent, BadgeType> = {
  pink: 'team1',
  orange: 'team2',
  teal: 'team3',
  purple: 'neutral-weak',
};

/** 팀 이름 배지 (large). 개인 태스크는 회색 ‘개인’ */
export function TeamBadge({ teamId }: { teamId: ID | null }) {
  const team = teamId ? getTeam(teamId) : undefined;
  return (
    <Badge size="large" type={team ? TEAM_BADGE[team.accent] : 'neutral-weak'}>
      {team?.name ?? '개인'}
    </Badge>
  );
}

export default TeamBadge;
