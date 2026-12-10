import { api, apiBlob, getRefreshToken, setTokens } from './client';
import type * as T from './types';

const EI = '/email-integrations';

const post = (body?: unknown): RequestInit => ({
  method: 'POST',
  body: body === undefined ? undefined : JSON.stringify(body),
});

const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) });

export const authApi = {
  /** Guarda los tokens. Con password_change_required el token es restringido. */
  async login(tenant_slug: string, email: string, password: string): Promise<T.TokenResponse> {
    const t = await api<T.TokenResponse>('/auth/login', post({ tenant_slug, email, password }), false);
    setTokens(t);
    return t;
  },
  async logout(): Promise<void> {
    const rt = getRefreshToken();
    if (rt) {
      await api<void>('/auth/logout', post({ refresh_token: rt })).catch(() => undefined);
    }
    setTokens(null);
  },
  me: () => api<T.Me>('/me'),
  updateMe: (body: { first_name: string; last_name: string }) => api<T.Me>('/me', patch(body)),
  users: () => api<T.TenantUser[]>('/users'),
  /**
   * Con token restringido basta `new_password`; en autoservicio va también `current_password`.
   * Cierra todas las sesiones y devuelve tokens nuevos: se guardan aquí.
   */
  async changePassword(body: { new_password: string; current_password?: string }): Promise<T.TokenResponse> {
    const t = await api<T.TokenResponse>('/auth/password/change', post(body), false);
    setTokens(t);
    return t;
  },
  previewInvitation: (token: string) =>
    api<T.InvitationPreview>('/auth/invitations/preview', post({ token }), false),
  async acceptInvitation(body: T.InvitationAcceptIn): Promise<T.InvitationAcceptResult> {
    const t = await api<T.InvitationAcceptResult>('/auth/invitations/accept', post(body), false);
    setTokens(t);
    return t;
  },
};

/** SPEC 22: administración de usuarios (owner/admin). */
export const usersApi = {
  list: (params: { status?: T.MembershipStatus[]; q?: string } = {}) => {
    const q = new URLSearchParams();
    params.status?.forEach((s) => q.append('status', s));
    if (params.q) q.set('q', params.q);
    const qs = q.toString();
    return api<T.TenantUser[]>(`/users${qs ? `?${qs}` : ''}`);
  },
  get: (id: string) => api<T.TenantUser>(`/users/${id}`),
  /** Solo lo que cambia. */
  update: (id: string, body: T.TenantUserPatch) => api<T.TenantUser>(`/users/${id}`, patch(body)),
  remove: (id: string) => api<void>(`/users/${id}`, { method: 'DELETE' }),
  resetPassword: (id: string) => api<T.TemporaryPassword>(`/users/${id}/password-reset`, post()),
  invitations: (status: T.InvitationStatus[] = ['pending', 'expired']) => {
    const q = new URLSearchParams();
    status.forEach((s) => q.append('status', s));
    return api<T.Invitation[]>(`/users/invitations?${q}`);
  },
  invite: (body: T.InvitationIn) => api<T.InvitationIssued>('/users/invitations', post(body)),
  resendInvitation: (id: string) => api<T.InvitationIssued>(`/users/invitations/${id}/resend`, post()),
  revokeInvitation: (id: string) => api<void>(`/users/invitations/${id}`, { method: 'DELETE' }),
};

export const integrationsApi = {
  providers: () => api<T.ProviderInfo[]>(`${EI}/providers`),
  list: () => api<T.EmailConnection[]>(EI),
  get: (id: string) => api<T.EmailConnection>(`${EI}/${id}`),
  authorize: (provider: Exclude<T.ProviderId, 'imap'>) =>
    api<T.AuthorizationStart>(`${EI}/${provider}/authorize`, post()),
  connectImap: (body: T.ImapConnectIn) => api<T.EmailConnection>(`${EI}/imap`, post(body)),
  test: (id: string) => api<T.ConnectionTest>(`${EI}/${id}/test`, post()),
  disconnect: (id: string) =>
    api<T.EmailConnection | undefined>(`${EI}/${id}`, { method: 'DELETE' }),
  sync: (id: string) => api<T.SyncRun>(`${EI}/${id}/sync`, post()),
  syncRun: (id: string, runId: string) => api<T.SyncRun>(`${EI}/${id}/sync-runs/${runId}`),
  messages: (id: string, cursor?: string | null, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    if (cursor) {
      q.set('cursor', cursor);
    }
    return api<T.MessagePage>(`${EI}/${id}/messages?${q}`);
  },
  message: (connectionId: string, messageId: string) =>
    api<T.MessageDetail>(`${EI}/${connectionId}/messages/${messageId}`),
};

export const casesApi = {
  list: (params: {
    estado?: T.CaseStatus;
    radicado?: string;
    cursor?: string | null;
    limit?: number;
  } = {}) => {
    const q = new URLSearchParams({ limit: String(params.limit ?? 50) });
    if (params.estado) q.set('estado', params.estado);
    if (params.radicado) q.set('radicado', params.radicado);
    if (params.cursor) q.set('cursor', params.cursor);
    return api<T.CasePage>(`/cases?${q}`);
  },
  get: (id: string) => api<T.CaseDetail>(`/cases/${id}`),
  recordResponse: (attachmentId: string, body: T.DocumentResponseIn) =>
    api<T.DocumentResponse>(`/documents/${attachmentId}/response`, post(body)),
  voidResponse: (attachmentId: string, motivo: string) =>
    api<T.DocumentResponse>(`/documents/${attachmentId}/response/void`, post({ motivo })),
  /** Ficha del caso (SPEC 21). Responde `no-store`: no persistir en el cliente. */
  profile: (caseId: string) => api<T.CaseProfileResponse>(`/cases/${caseId}/ficha`),
  /** `based_on` = exactamente el `analisis_ids` de la ficha cargada. */
  reviewProfile: (caseId: string, ficha: T.CaseProfile) =>
    api<T.CaseProfileResponse>(`/cases/${caseId}/ficha`, {
      method: 'PUT',
      body: JSON.stringify({ ficha, based_on: ficha.analisis_ids }),
    }),
};

export const entityNamesApi = {
  list: () => api<T.EntityName[]>('/tenant/entity-names'),
  detection: () => api<T.EntityDetection>('/tenant/entity-names/deteccion'),
  create: (nombre: string, nit?: string) =>
    api<T.EntityName>('/tenant/entity-names', post(nit ? { nombre, nit } : { nombre })),
  remove: (id: string) => api<void>(`/tenant/entity-names/${id}`, { method: 'DELETE' }),
};

/** SPEC 27: entidad que contesta y quien firma las respuestas automáticas. GET 404 = sin configurar. */
export const responseProfileApi = {
  get: () => api<T.ResponseProfile>('/tenant/response-profile'),
  save: (body: T.ResponseProfileIn) =>
    api<T.ResponseProfile>('/tenant/response-profile', { method: 'PUT', body: JSON.stringify(body) }),
};

export const caseFilesApi = {
  tree: (caseId: string) => api<T.CaseFiles>(`/cases/${caseId}/files`),
  unassigned: (cursor?: string | null, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    if (cursor) q.set('cursor', cursor);
    return api<T.UnassignedPage>(`/case-messages/unassigned?${q}`);
  },
  unassignedCount: () => api<T.UnassignedCount>('/case-messages/unassigned/count'),
  assign: (messageId: string, target: { case_id: string } | { radicado: string }) =>
    api<T.CaseMessageLink>(`/case-messages/${messageId}/case`, {
      method: 'PUT',
      body: JSON.stringify(target),
    }),
  /** Abrir / descargar: siempre blob autenticado (nunca `<a href>` directo). */
  content: (itemId: string) => apiBlob(`/case-files/items/${itemId}/content`),
  contentUrl: (itemId: string) => `/case-files/items/${itemId}/content`,
  /** @deprecated usar `content` */
  contentBlob: (itemId: string) => apiBlob(`/case-files/items/${itemId}/content`),
  createFolder: (caseId: string, name: string, parentId?: string | null) =>
    api<T.CaseFolderRef>(`/cases/${caseId}/folders`, post({ name, parent_id: parentId ?? null })),
  patchFolder: (folderId: string, patch: T.CaseFolderPatch) =>
    api<T.CaseFolderRef>(`/case-folders/${folderId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteFolder: (folderId: string) =>
    api<void>(`/case-folders/${folderId}`, { method: 'DELETE' }),
  restoreFolder: (folderId: string) =>
    api<T.CaseFolderRef>(`/case-folders/${folderId}/restore`, post()),
  upload: (folderId: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api<T.CaseUpload>(`/case-folders/${folderId}/uploads`, {
      method: 'POST',
      body: form,
    });
  },
  patchItem: (itemId: string, patch: T.CaseItemPatch) =>
    api<T.CaseItemRef>(`/case-files/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  deleteItem: (itemId: string) =>
    api<void>(`/case-files/items/${itemId}`, { method: 'DELETE' }),
  restoreItem: (itemId: string) =>
    api<T.CaseItemRef>(`/case-files/items/${itemId}/restore`, post()),
  trash: (caseId: string) => api<T.CaseTrash>(`/cases/${caseId}/trash`),
};

/** Gestión procesal del correo (SPEC 25): soportes PDF que quedan en el expediente del caso. */
export const gestionApi = {
  list: (messageId: string) => api<T.GestionProcesal>(`/messages/${messageId}/gestion-procesal`),
  /** De 1 a 5 PDF por envío con sus observaciones (obligatorias); todos o ninguno. */
  upload: (messageId: string, files: File[], observaciones: string, plantilla?: T.GestionPlantilla | null) => {
    const form = new FormData();
    form.append('observaciones', observaciones);
    if (plantilla) form.append('plantilla', plantilla);
    for (const f of files) form.append('files', f);
    return api<T.GestionSupport[]>(`/messages/${messageId}/gestion-procesal`, {
      method: 'POST',
      body: form,
    });
  },
  /** Vuelve a poner en cola una respuesta `failed` (409 response_not_retryable si no lo está). */
  retryResponse: (messageId: string, responseId: string) =>
    api<void>(`/messages/${messageId}/gestion-procesal/respuestas/${responseId}/reintentar`, { method: 'POST' }),
  /** Plantilla que ve el modelo en la observación (sin saber la marcada). 409 si la respuesta automática está apagada. */
  suggest: (messageId: string, observaciones: string) =>
    api<T.GestionSuggestion>(`/messages/${messageId}/gestion-procesal/sugerencia`, {
      method: 'POST',
      body: JSON.stringify({ observaciones }),
    }),
};

export const dashboardApi = {
  summary: (dias = 30, dias_vencimiento = 10) => {
    const q = new URLSearchParams({
      dias: String(dias),
      dias_vencimiento: String(dias_vencimiento),
    });
    return api<T.DashboardSummary>(`/dashboard/summary?${q}`);
  },
};

export const documentsApi = {
  list: (filters: T.DocumentFilters = {}, cursor?: string | null, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== null) q.set(k, String(v));
    }
    if (cursor) q.set('cursor', cursor);
    return api<T.DocumentPage>(`/documents?${q}`);
  },
  get: (id: string) => api<T.DocumentDetail>(`/documents/${id}`),
  text: (id: string) => api<T.PageText[]>(`/documents/${id}/text`),
  review: (id: string, fields: Partial<Record<keyof T.DocumentFields, unknown>>) =>
    api<T.DocumentDetail>(`/documents/${id}/extraction`, {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    }),
  pdf: (d: { connection_id: string; message_id: string; attachment_id: string }) =>
    apiBlob(`${EI}/${d.connection_id}/messages/${d.message_id}/attachments/${d.attachment_id}`),
};

/** Bandeja por correo: una fila por correo con todos sus documentos. */
export const inboxApi = {
  /** Mismos filtros que /documents (más los de asignación): el correo sale si alguno de sus documentos cumple. */
  list: (filters: T.InboxFilters = {}, cursor?: string | null, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== null) q.set(k, String(v));
    }
    if (cursor) q.set('cursor', cursor);
    return api<T.InboxMessagePage>(`/messages?${q}`);
  },
  get: (messageId: string) => api<T.InboxMessageDetail>(`/messages/${messageId}`),
  /** Confirma o corrige la ficha unificada del correo. 409 = llegó un análisis más reciente. */
  review: (messageId: string, analysis_id: string, ficha: T.MessageAnalysis) =>
    api<T.InboxMessageDetail>(`/messages/${messageId}/analysis`, {
      method: 'PUT',
      body: JSON.stringify({ analysis_id, ficha }),
    }),
  /** Pide de nuevo el análisis (lo hace el worker en segundo plano). */
  reanalyze: (messageId: string) =>
    api<T.InboxMessageDetail>(`/messages/${messageId}/analysis/retry`, post()),
  /** SPEC 24 (owner/admin): asigna o reasigna el correo. 422 assignee_not_found = usuario no activo. */
  assign: (messageId: string, userId: string) =>
    api<T.InboxMessageDetail>(`/messages/${messageId}/assignment`, {
      method: 'PUT',
      body: JSON.stringify({ user_id: userId }),
    }),
};

/** SPEC 24: carga de los revisores (owner/admin/member; 403 para auxiliar). */
export const assignmentsApi = {
  workload: () => api<T.AssigneeWorkload[]>('/assignments/workload'),
};

export const alertsApi = {
  list: (
    params: {
      no_leidas?: boolean;
      tipo?: T.AlertType;
      cursor?: string | null;
      limit?: number;
    } = {},
  ) => {
    const q = new URLSearchParams({ limit: String(params.limit ?? 50) });
    if (params.no_leidas) q.set('no_leidas', 'true');
    if (params.tipo) q.set('tipo', params.tipo);
    if (params.cursor) q.set('cursor', params.cursor);
    return api<T.AlertPage>(`/alerts?${q}`);
  },
  unreadCount: () => api<{ no_leidas: number }>('/alerts/unread-count'),
  read: (id: string) => api<void>(`/alerts/${id}/read`, post()),
  readAll: () => api<void>('/alerts/read-all', post()),
};
