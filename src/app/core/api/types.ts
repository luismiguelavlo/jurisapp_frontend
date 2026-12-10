export type Role = 'owner' | 'admin' | 'member' | 'auxiliar';
export type ProviderId = 'microsoft_graph' | 'gmail' | 'imap';
export type ConnectionStatus =
  | 'pending'
  | 'active'
  | 'reauth_required'
  | 'error'
  | 'disconnected';
export type SyncRunStatus = 'queued' | 'running' | 'succeeded' | 'failed';
export type ErrorCode =
  | 'invalid_state'
  | 'consent_denied'
  | 'insufficient_scopes'
  | 'credentials_revoked'
  | 'account_mismatch'
  | 'invalid_configuration'
  | 'provider_unavailable'
  | 'rate_limited'
  | 'connection_inactive'
  | 'destination_not_allowed'
  | 'tls_verification_failed'
  | 'invalid_credentials'
  | 'connection_already_exists'
  | 'secret_delete_failed'
  | 'internal_error'
  | 'term_required'
  | 'response_exists'
  | 'no_active_response'
  | 'invalid_responded_at'
  | 'invalid_cursor'
  | 'invalid_document_fields'
  | 'document_not_extracted'
  | 'case_profile_outdated'
  | 'invalid_entity_name'
  | 'entity_name_already_exists'
  | 'entity_name_limit_reached';

export interface TokenResponse {
  access_token: string;
  /** null solo con password_change_required: token restringido, no renovable. */
  refresh_token: string | null;
  token_type: 'bearer';
  expires_in: number;
  password_change_required: boolean;
}

export interface Me {
  user_id: string;
  email: string;
  tenant: { id: string; slug: string; name: string };
  role: Role;
  first_name: string | null;
  last_name: string | null;
  /** Cargo en este tenant. */
  job_title: string | null;
  password_change_required: boolean;
}

export interface ProviderInfo {
  provider: ProviderId;
  auth_method: 'oauth2' | 'password';
  supports_incremental_sync: boolean;
  supports_revocation: boolean;
}

export interface EmailConnection {
  id: string;
  provider: ProviderId;
  mailbox_address: string;
  status: ConnectionStatus;
  granted_scopes: string[];
  last_sync_at: string | null;
  last_error_code: ErrorCode | null;
  created_at: string;
  disconnected_at: string | null;
  imap_host: string | null;
  imap_port: number | null;
}

export interface ImapConnectIn {
  mailbox_address: string;
  host: string;
  port?: number;
  username: string;
  password: string;
}

export interface AuthorizationStart {
  authorization_url: string;
  expires_in: number;
}

export interface ConnectionTest {
  ok: boolean;
  connection: EmailConnection;
}

export interface SyncRun {
  id: string;
  connection_id: string;
  status: SyncRunStatus;
  pages_fetched: number;
  messages_seen: number;
  messages_inserted: number;
  has_more: boolean;
  error_code: ErrorCode | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface EmailMessage {
  id: string;
  sender: string | null;
  subject: string | null;
  received_at: string | null;
  has_attachments: boolean;
  first_seen_at: string;
  content_status?: string;
}

export interface MessagePage {
  items: EmailMessage[];
  next_cursor: string | null;
}

export interface MessageAttachment {
  id: string;
  filename: string;
  size_bytes: number;
  sha256: string;
  document_status: string;
}

export interface MessageDetail {
  id: string;
  sender: string | null;
  subject: string | null;
  received_at: string | null;
  has_attachments: boolean;
  first_seen_at: string;
  content_status: string;
  body_text: string | null;
  body_html: string | null;
  body_truncated: boolean;
  attachments_skipped: number;
  attachments: MessageAttachment[];
}

// —— Casos / documentos / dashboard / alertas ——

export type CaseStatus = 'por_vencer' | 'en_termino' | 'vencido' | 'respondido' | 'sin_termino';
export type DeadlineStatus = 'por_vencer' | 'en_termino' | 'vencido' | 'sin_termino';
export type ResponseStatus =
  | 'no_requiere'
  | 'pendiente'
  | 'vencido_sin_respuesta'
  | 'respondido';
export type ResponseMedium = 'correo' | 'ventanilla_virtual' | 'presencial' | 'otro';

export interface DocumentResponse {
  id: string;
  responded_at: string;
  medio: ResponseMedium | null;
  referencia: string | null;
  recorded_by: string;
  created_at: string;
  voided_at: string | null;
  voided_by: string | null;
  void_reason: string | null;
}

export interface DocumentResponseIn {
  responded_at: string;
  medio?: ResponseMedium;
  referencia?: string;
}

export interface ResponseFields {
  respuesta_estado: ResponseStatus;
  a_tiempo: boolean | null;
  respuesta: DocumentResponse | null;
}

export interface CaseSummary {
  id: string;
  radicado: string;
  estado: CaseStatus;
  proximo_vencimiento: string | null;
  providencias: number;
  /** Correos agrupados en el caso (SPEC 19). */
  mensajes_count: number;
}

export interface UnassignedCount {
  total: number;
  adjuntos: number;
}

export interface CasePage {
  items: CaseSummary[];
  next_cursor: string | null;
}

export interface TimelineEntry extends ResponseFields {
  attachment_id: string;
  /** Correo que trajo el documento → GET /messages/{message_id}. */
  message_id: string;
  filename: string;
  clase: string | null;
  subtipo: string | null;
  fecha_providencia: string | null;
  juzgado: string | null;
  notified_at: string;
  termino: {
    cantidad: number;
    unidad: 'horas' | 'dias' | 'dias_habiles';
    confianza: string | null;
  } | null;
  vence_at: string | null;
  estado: DeadlineStatus;
}

export interface CaseDetail extends CaseSummary {
  timeline: TimelineEntry[];
  /** Todos los correos del radicado, el más reciente primero. */
  mensajes: InboxMessage[];
}

/** SPEC 22: gestión de usuarios. */
export type MembershipStatus = 'active' | 'suspended' | 'removed';
export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

/** GET /users. También resuelve emails de uploaded_by / deleted_by / assigned_by. */
export interface TenantUser {
  id: string;
  email: string;
  role: Role;
  /** = status === 'active'. */
  is_active: boolean;
  first_name: string | null;
  last_name: string | null;
  job_title: string | null;
  status: MembershipStatus;
  /** Solo owner/admin; null para member. */
  password_change_required: boolean | null;
  last_login_at: string | null;
  invited_by: string | null;
  status_changed_at: string | null;
  status_changed_by: string | null;
  created_at: string | null;
  updated_at: string | null;
  /** SPEC 24: entra en el reparto automático de correos. Visible para todos los roles. */
  receives_assignments: boolean;
}

export interface TenantUserPatch {
  first_name?: string;
  last_name?: string;
  /** null o "" borra el cargo. */
  job_title?: string | null;
  role?: Role;
  status?: 'active' | 'suspended';
  /** SPEC 24. No admite null. */
  receives_assignments?: boolean;
}

// —— Asignación de correos (SPEC 24, docs/integracion-asignacion-correos.md) ——

export type AssignmentOrigin = 'automatica' | 'manual';

/** A quién está asignado el correo y desde cuándo. */
export interface MessageAssignment {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  /** Fecha de la asignación VIGENTE: una reasignación la cambia. */
  asignado_at: string;
  origen: AssignmentOrigin;
  /** Quien reasignó a mano; null en las automáticas. */
  asignado_por: string | null;
}

/** GET /assignments/workload. */
export interface AssigneeWorkload {
  user_id: string;
  first_name: string | null;
  last_name: string | null;
  email: string;
  role: Role;
  status: MembershipStatus;
  receives_assignments: boolean;
  /** Sin revisar: lo que equilibra el reparto. */
  pendientes: number;
  total: number;
  ultima_asignacion_at: string | null;
}

export interface Invitation {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  job_title: string | null;
  role: Role;
  status: InvitationStatus;
  expires_at: string;
  invited_by: string;
  send_count: number;
  last_sent_at: string;
  accepted_at: string | null;
  accepted_user_id: string | null;
  revoked_at: string | null;
  revoked_by: string | null;
  created_at: string;
}

export interface InvitationIn {
  email: string;
  first_name: string;
  last_name: string;
  job_title?: string | null;
  role?: Role;
}

export interface InvitationIssued {
  invitation: Invitation;
  /** null si el backend no tiene APP_PUBLIC_URL. */
  invitation_url: string | null;
  invitation_token: string;
  email_sent: boolean;
}

export interface InvitationPreview {
  email: string;
  first_name: string;
  last_name: string;
  job_title: string | null;
  role: Role;
  tenant_name: string;
  expires_at: string;
  /** true: pedir la contraseña ACTUAL, no crear una. */
  account_exists: boolean;
  password_min_length: number;
}

export interface InvitationAcceptIn {
  token: string;
  password: string;
  first_name?: string;
  last_name?: string;
}

export interface InvitationAcceptResult extends TokenResponse {
  tenant_slug: string;
}

export interface TemporaryPassword {
  /** Mostrar UNA vez. */
  temporary_password: string;
  expires_at: string;
}

/** Expediente SPEC 19/20 */
export type RadicadoSource = 'pdf_revisado' | 'pdf' | 'asunto' | 'cuerpo' | 'manual';
export type CaseItemKind = 'adjunto' | 'cuerpo' | 'subido';

export interface CaseFolderItem {
  id: string;
  kind: CaseItemKind;
  message_id: string | null;
  attachment_id: string | null;
  filename: string | null;
  content_type: string | null;
  size_bytes: number | null;
  created_at: string;
  upload_id: string | null;
  uploaded_by: string | null;
}

export interface CaseFolder {
  id: string;
  name: string;
  origen: 'correo' | 'manual';
  depth: number;
  created_at: string;
  correo: {
    message_id: string;
    sender: string | null;
    subject: string | null;
    received_at: string | null;
    radicado_source: RadicadoSource | null;
    radicado_conflicto: boolean;
  } | null;
  items: CaseFolderItem[];
  children: CaseFolder[];
  /** Carpeta "Gestión procesal" de ese correo (SPEC 25); null en las demás. */
  gestion_message_id?: string | null;
}

export interface CaseFiles {
  case_id: string;
  radicado: string;
  folders: CaseFolder[];
}

export interface UnassignedMessage {
  message_id: string;
  connection_id: string;
  sender: string | null;
  subject: string | null;
  received_at: string | null;
  attachments: number;
  updated_at: string;
}

export interface UnassignedPage {
  items: UnassignedMessage[];
  next_cursor: string | null;
}

export interface CaseMessageLink {
  message_id: string;
  case_id: string | null;
  radicado: string | null;
  radicado_source: RadicadoSource | null;
  radicado_conflicto: boolean;
  assigned_by: string | null;
  updated_at: string;
}

export interface CaseFolderRef {
  id: string;
  case_id: string;
  parent_id: string | null;
  name: string;
  origen: 'correo' | 'manual';
  depth: number;
}

export type CaseFolderPatch = { name: string } | { parent_id: string | null };

export interface CaseUpload {
  item_id: string;
  upload_id: string;
  case_id: string;
  folder_id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  uploaded_by: string;
  created_at: string;
}

/** Soporte PDF de la gestión procesal de un correo (SPEC 25). Es un item `subido` del expediente. */
export interface GestionSupport {
  item_id: string;
  upload_id: string;
  case_id: string;
  /** Carpeta "Gestión procesal" (o donde esté ahora dentro del expediente). */
  folder_id: string;
  filename: string;
  content_type: 'application/pdf';
  size_bytes: number;
  uploaded_by: string;
  uploaded_by_first_name: string | null;
  uploaded_by_last_name: string | null;
  uploaded_by_email: string;
  created_at: string;
  /** Observaciones del envío en que se anexó (las mismas para todos sus PDF); null en soportes anteriores. */
  observaciones: string | null;
}

export type GestionResponseStatus = 'pending' | 'running' | 'sent' | 'skipped' | 'failed';

/** Respuesta automática al juzgado de un envío de la gestión procesal (SPEC 27). */
export interface GestionResponse {
  id: string;
  status: GestionResponseStatus;
  /** La que se usó; null mientras no se ha redactado. */
  plantilla: GestionPlantilla | null;
  plantilla_elegida: GestionPlantilla | null;
  motivo: string | null;
  error_code: string | null;
  observaciones: string;
  requested_by: string;
  attempts: number;
  to_address: string | null;
  cc_addresses: string[] | null;
  created_at: string;
  sent_at: string | null;
  /** Item del Word en el expediente; descarga con GET /case-files/items/{item_id}/content. */
  item_id: string | null;
  filename: string | null;
}

export interface GestionProcesal {
  /** Del más antiguo al más reciente; sin los de la papelera. */
  soportes: GestionSupport[];
  /** Del más antiguo al más reciente; vacía con la respuesta automática desactivada. */
  respuestas?: GestionResponse[];
}

/** Máximo de PDF por envío en la gestión procesal (sin tope total por correo). */
export const GESTION_MAX_FILES = 5;

/** Máximo de caracteres de las observaciones de un envío de la gestión procesal. */
export const GESTION_OBSERVACIONES_MAX = 2000;

/** Plantilla de la contestación al juzgado que marca el revisor (SPEC 27); manda sobre la del modelo. */
export type GestionPlantilla = 'hecho_superado' | 'falta_legitimacion_pasiva';

export const GESTION_PLANTILLA_LABEL: Record<GestionPlantilla, string> = {
  hecho_superado: 'Hecho superado',
  falta_legitimacion_pasiva: 'Falta de legitimación por pasiva',
};

/** Entidad que contesta y quien firma las respuestas automáticas al juzgado (SPEC 27). */
export interface ResponseProfileIn {
  entidad_nombre: string;
  entidad_nit: string;
  firmante_nombre: string;
  firmante_identificacion: string;
  firmante_tarjeta_profesional: string | null;
}

export interface ResponseProfile extends ResponseProfileIn {
  updated_by: string;
  updated_at: string;
}

/** POST /messages/{id}/gestion-procesal/sugerencia: lo que ve el modelo en la observación. */
export interface GestionSuggestion {
  plantilla: GestionPlantilla | 'ninguna';
  motivo: string;
}

export interface CaseItemRef {
  id: string;
  case_id: string;
  folder_id: string;
  kind: CaseItemKind;
  upload_id: string | null;
  filename: string | null;
}

export type CaseItemPatch = { name: string } | { folder_id: string };

export interface CaseTrash {
  case_id: string;
  folders: {
    id: string;
    parent_id: string | null;
    name: string;
    depth: number;
    deleted_at: string;
    deleted_by: string;
  }[];
  items: {
    id: string;
    folder_id: string;
    upload_id: string;
    filename: string;
    content_type: string;
    size_bytes: number;
    uploaded_by: string;
    created_at: string;
    deleted_at: string;
    deleted_by: string;
  }[];
}

export const UPLOAD_ACCEPT = '.pdf,.docx,.xlsx,.jpg,.jpeg,.png';
export const UPLOAD_MAX_BYTES = 25 * 1024 * 1024;

export type LlmField =
  | 'partes'
  | 'tipo_providencia'
  | 'termino_contestar'
  | 'fecha_providencia'
  | 'juzgado';

export interface MessageOrigin {
  remitente: string | null;
  asunto: string | null;
  recibido_at: string | null;
}

export type DocumentStatus =
  | 'not_requested'
  | 'pending'
  | 'failed'
  | 'extracted'
  | 'needs_ocr';

export type ReviewStatus = 'unreviewed' | 'confirmed' | 'corrected';

export interface DocumentFilters {
  radicado?: string;
  clase?: 'auto' | 'sentencia' | 'desconocido';
  fecha_desde?: string;
  fecha_hasta?: string;
  document_status?: DocumentStatus;
  review_status?: ReviewStatus;
  confianza_baja?: boolean;
  sugerido_ia?: boolean;
}

/** Filtros de GET /messages: los de /documents más los de asignación (SPEC 24; el auxiliar no los usa). */
export interface InboxFilters extends DocumentFilters {
  asignado_a?: string;
  sin_asignar?: boolean;
}

export type Confianza = 'alta' | 'media' | 'baja';
export type Clase = 'auto' | 'sentencia' | 'desconocido';
export type Subtipo =
  | 'admisorio'
  | 'requerimiento'
  | 'apertura_desacato'
  | 'sancion_desacato'
  | 'inadmite'
  | 'rechaza'
  | 'concede_impugnacion'
  | 'otro'
  | 'primera_instancia'
  | 'segunda_instancia';
export type Especialidad =
  | 'penal'
  | 'civil'
  | 'laboral'
  | 'familia'
  | 'administrativo'
  | 'promiscuo'
  | 'pequenas_causas';
export type Categoria = 'municipal' | 'circuito' | 'tribunal';
export type Unidad = 'horas' | 'dias' | 'dias_habiles';
export type ParteRol = 'accionante' | 'accionado' | 'vinculado';
export type TipoId = 'NIT' | 'CC' | 'CE' | 'PA' | 'TI';

export interface Campo<V> {
  valor: V | null;
  confianza: Confianza | null;
  pagina: number | null;
}

export interface Juzgado {
  nombre: string;
  numero: number | null;
  especialidad: Especialidad | null;
  categoria: Categoria | null;
  ciudad: string | null;
  departamento: string | null;
}

export interface Parte {
  rol: ParteRol;
  nombre: string;
  confianza: Confianza;
  pagina: number | null;
  identificacion: {
    tipo: TipoId;
    numero: string;
    fuente: 'documento' | 'catalogo';
  } | null;
}

export interface DocumentFields {
  tipo_providencia: Campo<{ clase: Clase; subtipo: Subtipo | null }>;
  fecha_providencia: Campo<string>;
  radicado: Campo<{ normalizado: string; original: string }>;
  juzgado: Campo<Juzgado>;
  correo_juzgado: Campo<string>;
  termino_contestar: Campo<{ cantidad: number; unidad: Unidad; texto: string | null }>;
  partes: Parte[];
}

export interface DocumentItem extends ResponseFields {
  attachment_id: string;
  connection_id: string;
  message_id: string;
  filename: string;
  document_status: DocumentStatus;
  review_status: ReviewStatus;
  fields: DocumentFields | null;
  case_id: string | null;
  vence_at: string | null;
  llm_fields: LlmField[];
  llm_model: string | null;
  correo: MessageOrigin;
}

export interface DocumentDetail extends DocumentItem {
  page_count: number | null;
  pages_without_text: number | null;
  extractor_version: string | null;
  error_code: string | null;
  last_review: {
    reviewed_at: string;
    reviewed_by: string;
    changed_fields: string[];
  } | null;
  respuestas: DocumentResponse[];
  /** SPEC 21: análisis del documento; null = no analizado. */
  analysis?: DocumentAnalysis | null;
}

export interface DocumentPage {
  items: DocumentItem[];
  next_cursor: string | null;
}

export interface PageText {
  page_number: number;
  method: 'native' | 'ocr';
  has_text: boolean;
  truncated: boolean;
  text: string;
  ocr_confidence: number | null;
}

export interface DayCount {
  fecha: string;
  total: number;
}

export interface DashboardSummary {
  generado_at: string;
  periodo: { desde: string; hasta: string };
  documentos: {
    recibidos_hoy: number;
    recibidos_periodo: number;
    recibidos_periodo_anterior: number;
    por_estado: Record<DocumentStatus, number>;
    sin_revisar: number;
    confianza_baja_sin_revisar: number;
    sugeridos_ia_sin_revisar: number;
    sin_caso: number;
  };
  casos: Record<CaseStatus, number> & { total: number };
  respuestas_periodo: {
    total: number;
    a_tiempo: number;
    tarde: number;
    porcentaje_a_tiempo: number | null;
  };
  calidad: {
    documentos: number;
    revisados: number;
    corregidos: number;
    con_sugerencias_ia: number;
    con_ocr: number;
    campos: { alta: number; media: number; baja: number; sin_valor: number };
  };
  vencimientos_proximos: DayCount[];
  recibidos_por_dia: DayCount[];
  por_tipo: { clase: string | null; subtipo: string | null; total: number }[];
  top_juzgados: { juzgado: string; total: number }[];
}

export type AlertType = 'por_vencer' | 'vencido_sin_respuesta';

export interface Alert {
  id: string;
  tipo: AlertType;
  vence_at: string;
  case_id: string | null;
  attachment_id: string;
  created_at: string;
  leida: boolean;
  read_at: string | null;
  respuesta_estado: ResponseStatus;
  vigente: boolean;
}

export interface AlertPage {
  items: Alert[];
  next_cursor: string | null;
}

// —— Ficha del caso (SPEC 21) ——

export type TipoDocumento =
  | 'escrito_tutela'
  | 'auto'
  | 'sentencia'
  | 'notificacion'
  | 'incidente_desacato'
  | 'impugnacion'
  | 'contestacion'
  | 'anexo'
  | 'otro';

export interface Fuente {
  attachment_id: string;
  tipo_documento: TipoDocumento;
  /** Puede venir vacío. */
  paginas: number[];
}

export interface Seccion<T> {
  valor: T;
  fuentes: Fuente[];
  /** 'revision' = lo dejó una persona. */
  origen: 'modelo' | 'revision';
  nuevo_desde_revision: boolean;
}

export interface DatoContacto {
  valor: string;
  confianza: Confianza;
  pagina: number;
}

export type TipoIdPersona = 'CC' | 'TI' | 'CE' | 'PA' | 'RC' | 'PPT';

export interface IdentificacionPersona {
  tipo: TipoIdPersona;
  numero: string;
  confianza: Confianza;
  pagina: number;
}

export interface AccionanteFicha {
  nombre: string | null;
  municipio: string | null;
  edad: number | null;
  identificacion: IdentificacionPersona | null;
  telefonos: DatoContacto[];
  correo: DatoContacto | null;
  direccion: DatoContacto | null;
}

export type CalidadAgente =
  | 'agente_oficioso'
  | 'apoderado'
  | 'personero'
  | 'defensor'
  | 'familiar'
  | 'otro';

export interface AgenteOficioso {
  nombre: string;
  calidad: CalidadAgente;
  parentesco: string | null;
}

export type Regimen = 'contributivo' | 'subsidiado' | 'especial' | 'excepcion' | 'no_afiliado';

export interface Aseguradora {
  nombre: string;
  regimen: Regimen | null;
}

export interface MedidaFicha {
  solicitada: boolean;
  concedida: boolean | null;
  descripcion: string | null;
}

export interface Diagnostico {
  descripcion: string;
  cie10: string | null;
}

export type TipoTecnologia =
  | 'medicamento'
  | 'procedimiento'
  | 'insumo'
  | 'dispositivo'
  | 'consulta'
  | 'examen'
  | 'servicio'
  | 'transporte'
  | 'otro';

export interface Tecnologia {
  nombre: string;
  tipo: TipoTecnologia;
  presentacion: string | null;
  cantidad: string | null;
  posologia: string | null;
}

export type EstadoAntecedente = 'pendiente' | 'agotado' | 'negado' | 'entregado' | 'otro';

export interface Antecedente {
  /** YYYY-MM-DD */
  fecha: string | null;
  descripcion: string;
  /** Nº de fórmula, recibo u orden. */
  referencia: string | null;
  estado: EstadoAntecedente | null;
}

export interface ReclamoPrevio {
  entidad: string;
  fecha: string | null;
  numero: string | null;
  resumen: string | null;
}

export type TipoActuacion =
  | 'admisorio'
  | 'medida_provisional'
  | 'requerimiento'
  | 'fallo_primera'
  | 'fallo_segunda'
  | 'requerimiento_previo_desacato'
  | 'apertura_desacato'
  | 'decision_desacato'
  | 'consulta_desacato'
  | 'cierre'
  | 'otra';

export interface Sancionado {
  nombre: string | null;
  cargo: string | null;
  entidad: string | null;
  multa_smlmv: number | null;
  arresto_dias: number | null;
}

export type SentidoFallo = 'concede' | 'niega' | 'improcedente' | 'hecho_superado' | 'parcial';
export type DecisionDesacato = 'sanciona' | 'se_abstiene' | 'archiva' | 'cumplimiento';

export interface TerminoActuacion {
  cantidad: number;
  unidad: Unidad;
  texto: string | null;
}

export interface Actuacion {
  tipo: TipoActuacion;
  descripcion: string | null;
  fecha_providencia: string | null;
  termino: TerminoActuacion | null;
  /** Tal como aparecen: "la entidad accionada y las vinculadas". */
  destinatarios: string[];
  orden: string | null;
  /** Solo fallos. */
  sentido: SentidoFallo | null;
  decision_desacato: DecisionDesacato | null;
  sancionados: Sancionado[];
  pagina: number;
  /** La cita del modelo está literal en la página. */
  verificada: boolean;
}

export interface ActuacionFicha {
  actuacion: Actuacion;
  fuente: Fuente;
  nuevo_desde_revision: boolean;
  /** Derivados con la entidad del tenant. null = no se puede saber. */
  exige_respuesta_entidad: boolean | null;
  sentido_frente_entidad: 'favorable' | 'desfavorable' | null;
  sancion_entidad: boolean | null;
}

export type FuenteDeteccion = 'nombre_tenant' | 'dominio_buzon' | 'frecuencia';

export interface EntidadDetectada {
  nombre: string;
  fuentes: FuenteDeteccion[];
  casos: number;
  total_casos: number;
}

export interface ParteFicha {
  rol: 'accionado' | 'vinculado';
  nombre: string;
}

export interface CaseProfile {
  accionante: Seccion<AccionanteFicha> | null;
  agente_oficioso: Seccion<AgenteOficioso> | null;
  aseguradora: Seccion<Aseguradora> | null;
  lugar_atencion: Seccion<string> | null;
  objeto: Seccion<string> | null;
  hechos_resumen: Seccion<string> | null;
  derechos_invocados: Seccion<string[]> | null;
  pretensiones: Seccion<string[]> | null;
  tratamiento_integral_solicitado: Seccion<boolean> | null;
  medida_provisional: Seccion<MedidaFicha> | null;
  diagnosticos: Seccion<Diagnostico[]> | null;
  tecnologias: Seccion<Tecnologia[]> | null;
  antecedentes: Seccion<Antecedente[]> | null;
  reclamos_previos: Seccion<ReclamoPrevio[]> | null;
  pruebas_aportadas: Seccion<string[]> | null;
  partes: ParteFicha[];
  actuaciones: ActuacionFicha[];
  calidad_entidad: 'accionada' | 'vinculada' | 'no_aparece' | null;
  entidad_no_configurada: boolean;
  entidad_detectada: EntidadDetectada | null;
  /** Enviar como `based_on` al revisar. */
  analisis_ids: string[];
}

export interface CaseProfileResponse {
  ficha: CaseProfile;
  reviewed_at: string | null;
  /** user_id; email con /users. */
  reviewed_by: string | null;
}

// —— Análisis por documento (en /documents/{id}) ——

export interface DocumentAnalysis {
  tipo_documento: TipoDocumento;
  accionante: { nombre: string | null; municipio: string | null; edad: number | null } | null;
  contacto: {
    nombre: DatoContacto | null;
    identificacion: IdentificacionPersona | null;
    telefonos: DatoContacto[];
    correo: DatoContacto | null;
    direccion: DatoContacto | null;
  };
  agente_oficioso: AgenteOficioso | null;
  partes_mencionadas: ParteFicha[];
  aseguradora: Aseguradora | null;
  lugar_atencion: string | null;
  objeto: string | null;
  hechos_resumen: string | null;
  derechos_invocados: string[];
  pretensiones: string[];
  tratamiento_integral_solicitado: boolean | null;
  medida_provisional: MedidaFicha | null;
  diagnosticos: Diagnostico[];
  tecnologias: Tecnologia[];
  antecedentes: Antecedente[];
  reclamos_previos: ReclamoPrevio[];
  pruebas_aportadas: string[];
  actuaciones: Actuacion[];
  /** Dudas del modelo: páginas ilegibles, contradicciones. */
  observaciones: string | null;
  paginas_fuente: Record<string, number[]>;
}

// —— Entidad del tenant ——

export interface EntityName {
  id: string;
  nombre: string;
  nombre_normalizado: string;
  nit: string | null;
  created_at: string;
}

export interface EntityDetection {
  /** true = hay nombres configurados y la detección no se usa. */
  configurados: boolean;
  detectada: (EntidadDetectada & { nombre_normalizado: string }) | null;
}

// —— Bandeja por correo (GET /messages) ——

/** Caso del correo. Todo null (y radicado_conflicto false) = correo sin clasificar. */
export interface InboxMessageCase {
  case_id: string | null;
  radicado: string | null;
  radicado_source: RadicadoSource | null;
  /** true → algún documento trae un radicado distinto al del correo. */
  radicado_conflicto: boolean;
}

export type InboxDocumentStatus = Exclude<DocumentStatus, 'not_requested'>;

/** Resumen de cada documento dentro de la fila del correo. */
export interface InboxDocumentSummary {
  attachment_id: string;
  /** Texto no confiable: solo interpolación (escapada). */
  filename: string;
  document_status: InboxDocumentStatus;
  review_status: ReviewStatus;
  clase_providencia: string | null;
  vence_at: string | null;
  respuesta_estado: ResponseStatus;
}

/** Una fila de la bandeja = un correo. */
export interface InboxMessage {
  message_id: string;
  connection_id: string;
  correo: MessageOrigin;
  caso: InboxMessageCase;
  /** 0 solo en los correos del caso (sin PDF). */
  documentos_count: number;
  /** Agregados: el peor estado entre sus documentos. null si documentos_count === 0. */
  document_status: InboxDocumentStatus | null;
  review_status: ReviewStatus | null;
  respuesta_estado: ResponseStatus | null;
  /** Menor vence_at de los documentos pendientes de respuesta. */
  proximo_vencimiento: string | null;
  sugerido_ia: boolean;
  documentos: InboxDocumentSummary[];
  /** SPEC 24: revisor asignado y desde cuándo; null = sin asignar. */
  asignacion: MessageAssignment | null;
}

export interface InboxMessagePage {
  items: InboxMessage[];
  next_cursor: string | null;
}

export interface InboxMessageDetail extends InboxMessage {
  /** Mismo orden que `documentos`; cada uno es el objeto de GET /documents/{id} (visor y respuestas). */
  documentos_detalle: DocumentDetail[];
  /** Ficha UNIFICADA del correo: cuerpo y todos sus documentos analizados juntos. */
  analisis: MessageAnalysisState;
}

// —— Análisis unificado por correo ——

export interface IdentificacionProceso {
  radicado: string | null;
  despacho: string | null;
  municipio: string | null;
  departamento: string | null;
  correo_despacho: string | null;
}

/** Fuente del correo: el cuerpo (attachment_id null, índice 0) o un adjunto. */
export interface DocumentoFuente {
  indice: number;
  attachment_id: string | null;
  tipo_documento: TipoDocumento;
  /** Páginas globales del correo. */
  paginas: number[];
}

/** Página global n → fuente local. */
export interface PaginaFuente {
  n: number;
  attachment_id: string | null;
  pagina: number;
}

export interface MessageAnalysis extends DocumentAnalysis {
  resumen_lectura: string | null;
  /** Hechos en lista, cronológicos. */
  hechos: string[];
  identificacion: IdentificacionProceso;
  documentos: DocumentoFuente[];
  paginas: PaginaFuente[];
}

export type MessageAnalysisEstado = 'pendiente' | 'analizando' | 'listo' | 'fallido' | 'omitido';

/** Derivados de `ficha.actuaciones[i]` (mismo orden). */
export interface MessageActuacionDerivada {
  attachment_id: string | null;
  pagina: number | null;
  vence_at: string | null;
  exige_respuesta_entidad: boolean | null;
}

export interface MessageAnalysisState {
  estado: MessageAnalysisEstado;
  error_code: string | null;
  analysis_id: string | null;
  ficha: MessageAnalysis | null;
  origen: 'modelo' | 'revision' | null;
  revisado_at: string | null;
  revisado_por: string | null;
  analisis_posterior: boolean;
  desactualizado: boolean;
  calidad_entidad: 'accionada' | 'vinculada' | 'no_aparece' | null;
  actuaciones: MessageActuacionDerivada[];
}
