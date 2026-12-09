import { deploySetsApi } from '../services/api/deploySetsApi';
import type { DeployDetail, DeployOptions, DeployYear, DocDeployLink } from '../types/deploySet';
import { useQuery } from './useChangeSetQueries';

/** 배포 1년 보기(작업 024). enabled 가 거짓이면 읽지 않는다. 다른 창에서 고치면(BroadcastChannel) 다시 읽는다 */
export function useDeployYear(year: number | null, enabled: boolean) {
  return useQuery<DeployYear>(enabled ? `deploy-year|${year ?? ''}` : null,
    async () => (await deploySetsApi.year(year ?? undefined)).data.data);
}

/** 배포 묶음 자세히 */
export function useDeploySetDetail(id: number | null) {
  return useQuery<DeployDetail>(id ? `deploy|${id}` : null, async () => (await deploySetsApi.detail(id ?? 0)).data.data);
}

/** 배포일 고르기 목록·장소 제안·PR 버전 */
export function useDeployOptions(enabled = true) {
  return useQuery<DeployOptions>(enabled ? 'deploy-options' : null, async () => (await deploySetsApi.options()).data.data);
}

/** 문서 상세 "묶인 변경 건" 아래 배포 묶음 줄 */
export function useDocDeploys(docId: number | null) {
  return useQuery<DocDeployLink[]>(docId ? `doc-deploys|${docId}` : null,
    async () => (await deploySetsApi.docDeploys(docId ?? 0)).data.data);
}
