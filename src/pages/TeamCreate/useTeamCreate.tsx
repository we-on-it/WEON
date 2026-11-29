import { useState } from 'react';
import { TeamCreateModal } from './TeamCreateModal';
import { createTeamInDb, updateTeamInDb } from './teamApi';

/**
 * 사이드바 [+]로 여는 "새 팀 프로젝트" 모달.
 * `open`을 Sidebar의 onProjectCreate에 넘기고, `modal`을 화면 어딘가에 그려 주세요.
 * [다음]을 누르면 팀을 DB에 만들어요 (로컬 더미 데이터로 보고 있으면 목 데이터).
 * 다음 단계(마일스톤 · 그라운드룰)가 아직 없어서 [프로젝트 시작하기]도 지금은 닫기만 해요
 */
export function useTeamCreate() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);
  return {
    open: () => setIsOpen(true),
    modal: (
      <TeamCreateModal
        open={isOpen}
        onClose={close}
        onStart={close}
        createTeam={createTeamInDb}
        updateTeam={updateTeamInDb}
      />
    ),
  };
}
