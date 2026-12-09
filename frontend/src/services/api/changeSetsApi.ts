import { apiClient } from './client';
import type {
  ChangeRow,
  ChangeRowInput,
  ChangeRowFile,
  ChangeRowFileText,
  ChangeSetDetail,
  ChangeSetListItem,
  ChangeSetListParams,
  ChangeSetPrefill,
  ChangeSetSearchResult,
  ChangeSetSuggestions,
  ChangeSetVersions,
  CreateChangeSetInput,
  DocLinkInput,
  DocLinkedChangeSet,
  DocRole,
  DocText,
  Pagination,
  TargetHistory,
  TargetSuggestion,
  UpdateChangeRowInput,
  UpdateChangeSetInput,
  VersionSummary,
} from '../../types/changeSet';

/** 적응자료 변경 건 API (작업 014). 오류 문구는 응답 `detail` — 404 없음, 400 잘못된 값, 409 다른 근무자가 먼저 고침. */
export const changeSetsApi = {
  /** 배열 거르기(source·change_type·system)는 `source=a&source=b` 꼴로 보낸다 */
  list: (params: ChangeSetListParams) =>
    apiClient.get<{ data: ChangeSetListItem[]; pagination: Pagination }>('/adapt-changes', {
      params,
      paramsSerializer: { indexes: null },
    }),

  detail: (id: number) => apiClient.get<{ data: ChangeSetDetail }>(`/adapt-changes/${id}`),

  create: (data: CreateChangeSetInput) => apiClient.post<{ data: ChangeSetDetail }>('/adapt-changes', data),

  update: (id: number, data: UpdateChangeSetInput) =>
    apiClient.patch<{ data: ChangeSetDetail }>(`/adapt-changes/${id}`, data),

  remove: (id: number) => apiClient.delete<{ data: boolean }>(`/adapt-changes/${id}`),

  linkDoc: (id: number, data: DocLinkInput) =>
    apiClient.post<{ data: ChangeSetDetail }>(`/adapt-changes/${id}/docs`, data),

  updateDocLink: (id: number, techDocId: number, data: { role?: DocRole; sort_order?: number }) =>
    apiClient.patch<{ data: ChangeSetDetail }>(`/adapt-changes/${id}/docs/${techDocId}`, data),

  unlinkDoc: (id: number, techDocId: number) =>
    apiClient.delete<{ data: ChangeSetDetail }>(`/adapt-changes/${id}/docs/${techDocId}`),

  addRows: (id: number, rows: ChangeRowInput[]) =>
    apiClient.post<{ data: { row_ids: number[]; change_set: ChangeSetDetail } }>(`/adapt-changes/${id}/rows`, { rows }),

  updateRow: (rowId: number, data: UpdateChangeRowInput) =>
    apiClient.patch<{ data: ChangeRow }>(`/adapt-changes/rows/${rowId}`, data),

  removeRow: (rowId: number) => apiClient.delete<{ data: boolean }>(`/adapt-changes/rows/${rowId}`),

  /** 문서 상세 "묶인 변경 건" */
  setsOfDoc: (techDocId: number) =>
    apiClient.get<{ data: DocLinkedChangeSet[] }>(`/tech-docs/${techDocId}/adapt-changes`),

  targets: (params: { kind?: string; q?: string; limit?: number }) =>
    apiClient.get<{ data: TargetSuggestion[] }>('/adapt-changes/targets', { params }),

  targetHistory: (kind: string, name: string) =>
    apiClient.get<{ data: TargetHistory }>('/adapt-changes/targets/history', { params: { kind, name } }),

  versions: () => apiClient.get<{ data: ChangeSetVersions }>('/adapt-changes/versions'),

  suggestions: () => apiClient.get<{ data: ChangeSetSuggestions }>('/adapt-changes/suggestions'),

  /** 위 찾기칸 — 대상·변경 건(작업 내용 포함)·문서 본문 세 묶음 */
  search: (q: string) => apiClient.get<{ data: ChangeSetSearchResult }>('/adapt-changes/search', { params: { q } }),

  /** 연결 문서 본문 미리보기 */
  docText: (techDocId: number) => apiClient.get<{ data: DocText }>(`/adapt-changes/doc-text/${techDocId}`),

  versionSummary: (adaptVersion: string) =>
    apiClient.get<{ data: VersionSummary }>('/adapt-changes/versions/summary', { params: { adapt_version: adaptVersion } }),

  versionExcel: (adaptVersion: string) =>
    apiClient.get<Blob>('/adapt-changes/versions/summary/excel', { params: { adapt_version: adaptVersion }, responseType: 'blob' }),

  historyExcel: (kind: string, name: string) =>
    apiClient.get<Blob>('/adapt-changes/targets/history/excel', { params: { kind, name }, responseType: 'blob' }),

  /** 변경 줄 그림·파일 올리기 — 같은 줄·쪽·종류의 이전 것은 서버가 뺀다. 응답 = 고친 줄 */
  uploadRowFile: (rowId: number, side: ChangeRowFile['side'], kind: ChangeRowFile['file_kind'], file: File) => {
    const form = new FormData();
    form.append('side', side);
    form.append('file_kind', kind);
    form.append('file', file);
    return apiClient.post<{ data: ChangeRow }>(`/adapt-changes/rows/${rowId}/files`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },

  removeRowFile: (fileId: number) => apiClient.delete<{ data: ChangeRow }>(`/adapt-changes/row-files/${fileId}`),

  /** 텍스트 파일 본문(바뀐 줄 보기) */
  rowFileText: (fileId: number) => apiClient.get<{ data: ChangeRowFileText }>(`/adapt-changes/row-files/${fileId}/text`),

  prefill: (techDocId: number) =>
    apiClient.get<{ data: ChangeSetPrefill }>('/adapt-changes/prefill', { params: { tech_doc_id: techDocId } }),
};
