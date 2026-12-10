import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  GESTION_PLANTILLA_LABEL,
  type GestionResponse,
  type GestionResponseStatus,
} from '../../../../core/api/types';
import { formatBogotaDateTime } from '../../../../core/utils/date-format';
import { MaterialIcon } from '../../../../shared/components/material-icon/material-icon';

const STATUS: Record<GestionResponseStatus, { label: string; icon: string; tone: string }> = {
  pending: { label: 'En cola', icon: 'schedule', tone: 'bg-surface-container-high text-on-surface-variant' },
  running: { label: 'Redactando y enviando', icon: 'progress_activity', tone: 'bg-primary-fixed/50 text-primary' },
  sent: { label: 'Enviada al juzgado', icon: 'check_circle', tone: 'bg-[#E7F5EC] text-[#1E6B3A]' },
  skipped: { label: 'No enviada', icon: 'block', tone: 'bg-[#FEF7E6] text-[#5B4300]' },
  failed: { label: 'Falló', icon: 'error', tone: 'bg-[#FEF2F2] text-[#991B1B]' },
};

/** Qué hacer con cada error (SPEC 27). Sin entrada: mensaje genérico. */
const ERRORS: Record<string, string> = {
  response_profile_missing: 'Falta la firma de la entidad. Configúrala en Configuración → Entidad y reintenta.',
  sender_missing: 'No se pudo leer el remitente del correo del juzgado.',
  accionante_missing: 'La ficha del caso no tiene accionante. Complétala y reintenta.',
  message_without_case: 'El correo no está asociado a un proceso.',
  template_mismatch: 'La IA no redactó con el tipo de respuesta marcado. Reintenta o revisa la observación.',
  no_template: 'La observación no permite contestar con ninguna de las dos plantillas.',
  llm_timeout: 'La IA tardó demasiado. Reintenta.',
  llm_throttled: 'La IA está saturada. Reintenta en unos minutos.',
  llm_unavailable: 'La IA no está disponible. Reintenta en unos minutos.',
  llm_invalid_output: 'La IA devolvió una respuesta incompleta. Reintenta.',
  llm_daily_limit: 'Se alcanzó el límite diario de uso de la IA.',
  attachments_too_large: 'Los soportes superan el tamaño máximo del correo.',
  max_attempts: 'Se agotaron los intentos automáticos. Reintenta.',
};

/** Respuestas automáticas al juzgado de la gestión procesal del correo: estado, Word generado y reintento. */
@Component({
  selector: 'app-gestion-response-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MaterialIcon],
  template: `
    <ul class="m-0 p-0 list-none flex flex-col gap-2">
      @for (r of respuestas(); track r.id) {
        @let s = status[r.status];
        <li class="rounded-lg border border-outline-variant/50 px-3 py-2.5 flex flex-col gap-1.5">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-label-compact" [class]="s.tone">
              <app-material-icon [name]="s.icon" [size]="14" [className]="r.status === 'running' ? 'animate-spin' : ''" />
              {{ s.label }}
            </span>
            @if (r.plantilla ?? r.plantilla_elegida; as p) {
              <span class="text-label-compact text-on-surface">{{ labels[p] }}</span>
            }
            <span class="ml-auto text-caption text-on-surface-variant">
              {{ formatDate(r.sent_at ?? r.created_at) }}
            </span>
          </div>

          @if (r.status === 'sent' && r.to_address) {
            <p class="m-0 text-caption text-on-surface-variant">{{ recipients(r) }}</p>
          }
          @if (r.status === 'failed' || r.status === 'skipped') {
            <p class="m-0 text-caption" [class]="r.status === 'failed' ? 'text-error' : 'text-on-surface-variant'">
              {{ errorText(r) }}
            </p>
          }
          <p class="m-0 text-caption text-on-surface-variant line-clamp-2" [title]="r.observaciones">
            {{ r.observaciones }}
          </p>

          @if (r.item_id || r.status === 'failed') {
            <div class="flex flex-wrap gap-2 pt-0.5">
              @if (r.item_id) {
                <button type="button" [class]="btn" (click)="download.emit(r)">
                  <app-material-icon name="description" [size]="16" /> Descargar Word
                </button>
              }
              @if (r.status === 'failed' && canRetry()) {
                <button type="button" [class]="btn" [disabled]="retrying() === r.id" (click)="retry.emit(r)">
                  <app-material-icon name="refresh" [size]="16" />
                  {{ retrying() === r.id ? 'Reintentando…' : 'Reintentar' }}
                </button>
              }
            </div>
          }
        </li>
      }
    </ul>
  `,
})
export class GestionResponseList {
  readonly respuestas = input.required<GestionResponse[]>();
  readonly canRetry = input(true);
  readonly retrying = input<string | null>(null);
  readonly download = output<GestionResponse>();
  readonly retry = output<GestionResponse>();

  readonly status = STATUS;
  readonly labels = GESTION_PLANTILLA_LABEL;
  readonly formatDate = formatBogotaDateTime;
  readonly btn =
    'h-8 px-2.5 rounded-md border border-outline-variant bg-transparent text-label-compact text-on-surface cursor-pointer hover:bg-surface-container-low inline-flex items-center gap-1.5 disabled:opacity-50';

  recipients(r: GestionResponse): string {
    const cc = r.cc_addresses?.length ? `, con copia a ${r.cc_addresses.join(', ')}` : '';
    return `Para ${r.to_address}${cc}`;
  }

  errorText(r: GestionResponse): string {
    if (r.status === 'skipped') return r.motivo || ERRORS['no_template'];
    return (r.error_code && ERRORS[r.error_code]) || 'No se pudo enviar la respuesta. Reintenta.';
  }
}
