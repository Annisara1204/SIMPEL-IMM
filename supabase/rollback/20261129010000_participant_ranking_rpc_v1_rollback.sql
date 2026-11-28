-- Rollback untuk 20261129010000_participant_ranking_rpc_v1.sql
drop function if exists public.get_ranking_sources(uuid);
