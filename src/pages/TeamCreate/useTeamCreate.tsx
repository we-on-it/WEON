import { useState } from 'react';
import { teams } from '../../mocks/db';
import type { CreatedTeam } from './team';
import { TeamCreateModal } from './TeamCreateModal';
import { createTeamInDb, updateTeamInDb } from './teamApi';

/**
 * 사이드바 [+]로 여는 "새 팀 프로젝트" 모달.
 * `open`을 Sidebar의 onProjectCreate에 넘기고, `modal`을 화면 어딘가에 그려 주세요.
 * [다음]을 누르면 팀을 DB에 만들어요 (로컬 더미 데이터로 보고 있으면 목 데이터).
 * 2단계 [프로젝트 시작하기]: 모달을 닫고 새 팀의 팀 프로젝트 홈으로 가서 시작하기 모달(마일스톤 입력)을 바로 열어요 (&start=1).
 * 새 팀 slug는 createTeamInDb가 로컬 teams에 넣은 값에서 찾아요. 못 찾으면(로컬 더미 데이터 등) 닫기만 해요
 */
export function useTeamCreate() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  const start = (team: CreatedTeam) => {
    close();
    const slug = teams.find((t) => t.id === team.id)?.slug;
    // 새 팀은 지금 화면의 팀 목록에 없을 수 있어서, 페이지를 새로 열어 데이터를 다시 받아요
    if (slug) window.location.assign(`../team-project-home/?team=${encodeURIComponent(slug)}&start=1`);
  };
  return {
    open: () => setIsOpen(true),
    modal: (
      <TeamCreateModal
        open={isOpen}
        onClose={close}
        onStart={start}
        createTeam={createTeamInDb}
        updateTeam={updateTeamInDb}
      />
    ),
  };
}
