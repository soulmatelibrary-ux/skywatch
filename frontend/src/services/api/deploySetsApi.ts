import { apiClient } from './client';
import type {
  CommitResult, DeployDetail, DeployDocRole, DeployOptions, DeploySetInput, DeploySetUpdateInput, DeployYear,
  DocDeployLink, FileReadResult, UploadMeta,
} from '../../types/deploySet';

const FORM = { headers: { 'Content-Type': 'multipart/form-data' } };

/** 배포 묶음·심의 문서 올리기 API (작업 024). 오류 문구는 응답 `detail` — 404 없음, 400 잘못된 값, 409 다른 근무자가 먼저 고침. */
export const deploySetsApi = {
  year: (year?: number) => apiClient.get<{ data: DeployYear }>('/adapt-deploys/year', { params: year ? { year } : {} }),

  options: () => apiClient.get<{ data: DeployOptions }>('/adapt-deploys/options'),

  detail: (id: number) => apiClient.get<{ data: DeployDetail }>(`/adapt-deploys/${id}`),

  create: (data: DeploySetInput) => apiClient.post<{ data: DeployDetail }>('/adapt-deploys', data),

  update: (id: number, data: DeploySetUpdateInput) => apiClient.patch<{ data: DeployDetail }>(`/adapt-deploys/${id}`, data),

  remove: (id: number) => apiClient.delete<{ data: boolean }>(`/adapt-deploys/${id}`),

  /** 문서 없이 완료(결과 applied / 2주 confirmed) 표시·되돌리기 */
  mark: (id: number, mark: 'applied' | 'confirmed', on: boolean) =>
    apiClient.post<{ data: DeployDetail }>(`/adapt-deploys/${id}/marks`, { mark, on }),

  /** restore = 빼기 되돌리기(뺀 자리·장소로) */
  addItems: (id: number, changeSetIds: number[], restore?: { place: string | null; sort_order: number }) =>
    apiClient.post<{ data: { added: number; deploy: DeployDetail } }>(`/adapt-deploys/${id}/items`, { change_set_ids: changeSetIds, ...restore }),

  /** 응답 = 뺀 줄의 장소·순서(되돌리기용) */
  removeItem: (id: number, changeSetId: number) =>
    apiClient.delete<{ data: { place: string | null; sort_order: number } }>(`/adapt-deploys/${id}/items/${changeSetId}`),

  moveItem: (id: number, changeSetId: number, toId: number) =>
    apiClient.post<{ data: boolean }>(`/adapt-deploys/${id}/items/${changeSetId}/move`, { to_deploy_set_id: toId }),

  linkDoc: (id: number, techDocId: number, role: DeployDocRole) =>
    apiClient.post<{ data: DeployDetail }>(`/adapt-deploys/${id}/docs`, { tech_doc_id: techDocId, role }),

  unlinkDoc: (id: number, techDocId: number) => apiClient.delete<{ data: DeployDetail }>(`/adapt-deploys/${id}/docs/${techDocId}`),

  noDeploy: (changeSetId: number, on: boolean) =>
    apiClient.post<{ data: boolean }>(`/adapt-deploys/change-sets/${changeSetId}/no-deploy`, { on }),

  legacyMove: (changeSetId: number) =>
    apiClient.post<{ data: { deploy_set_id: number } }>(`/adapt-deploys/change-sets/${changeSetId}/legacy-move`),

  /** 파일 하나 미리 읽기(저장 없음) */
  readFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return apiClient.post<{ data: FileReadResult }>('/adapt-deploys/files/read', form, FORM);
  },

  /** 파일 하나 저장 — 관제문서 등록 + 심의 건/묶음 연결 */
  commitFile: (file: File, meta: UploadMeta) => {
    const form = new FormData();
    form.append('file', file);
    form.append('meta', JSON.stringify(meta));
    return apiClient.post<{ data: CommitResult }>('/adapt-deploys/files/commit', form, FORM);
  },

  docDeploys: (techDocId: number) => apiClient.get<{ data: DocDeployLink[] }>(`/tech-docs/${techDocId}/adapt-deploys`),
};
