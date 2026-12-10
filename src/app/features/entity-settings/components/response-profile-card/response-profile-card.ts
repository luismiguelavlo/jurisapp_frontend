import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { ApiError } from '../../../../core/api/client';
import { responseProfileApi } from '../../../../core/api/endpoints';
import { errorText } from '../../../../core/api/errors';
import type { ResponseProfileIn } from '../../../../core/api/types';
import { ToastService } from '../../../../core/services/toast.service';
import { AlertBanner } from '../../../../shared/components/alert-banner/alert-banner';

const FIELD =
  'w-full h-9 px-3 rounded-[6px] bg-surface-container-low text-body-default text-on-surface border-0 focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70';

type Campo = keyof ResponseProfileIn;

/** Límites del backend (SPEC 27): mínimo y máximo de caracteres. */
const LIMITS: Record<Campo, [number, number]> = {
  entidad_nombre: [2, 200],
  entidad_nit: [5, 30],
  firmante_nombre: [2, 200],
  firmante_identificacion: [3, 30],
  firmante_tarjeta_profesional: [0, 60],
};

const EMPTY: ResponseProfileIn = {
  entidad_nombre: '',
  entidad_nit: '',
  firmante_nombre: '',
  firmante_identificacion: '',
  firmante_tarjeta_profesional: '',
};

/**
 * Datos de quien contesta al juzgado (SPEC 27): entidad, NIT y abogado(a) que firma. Van en la firma de cada
 * respuesta automática; sin ellos, las respuestas fallan con `response_profile_missing`. owner/admin editan.
 */
@Component({
  selector: 'app-response-profile-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AlertBanner],
  template: `
    <section class="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-4">
      <div>
        <h2 class="m-0 text-headline-sm text-on-surface font-semibold">Firma de las respuestas al juzgado</h2>
        <p class="m-0 mt-1 text-body-compact text-on-surface-variant">
          Entidad y abogado(a) que firman las contestaciones automáticas de la gestión procesal.
        </p>
      </div>

      @if (loading()) {
        <p class="m-0 text-body-compact text-on-surface-variant">Cargando…</p>
      } @else if (loadError()) {
        <p class="m-0 text-body-compact text-error">
          {{ loadError() }}
          <button type="button" class="underline border-0 bg-transparent cursor-pointer text-inherit ml-1" (click)="load()">
            Reintentar
          </button>
        </p>
      } @else {
        @if (!configured()) {
          <app-alert-banner variant="warning">
            Sin estos datos no se puede enviar ninguna respuesta automática al juzgado.
          </app-alert-banner>
        }
        <form class="flex flex-col gap-3" (submit)="save($event)">
          <div class="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-3">
            <label class="flex flex-col gap-1 text-caption text-on-surface-variant">
              Nombre de la entidad
              <input [class]="field" maxlength="200" placeholder="Ej. Offimédicas S.A." [disabled]="!canManage()"
                [value]="form().entidad_nombre" (input)="set('entidad_nombre', $event)" />
            </label>
            <label class="flex flex-col gap-1 text-caption text-on-surface-variant">
              NIT
              <input [class]="field + ' font-mono'" maxlength="30" placeholder="900000000-1" [disabled]="!canManage()"
                [value]="form().entidad_nit" (input)="set('entidad_nit', $event)" />
            </label>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-[1fr_180px_160px] gap-3">
            <label class="flex flex-col gap-1 text-caption text-on-surface-variant">
              Nombre de quien firma
              <input [class]="field" maxlength="200" [disabled]="!canManage()"
                [value]="form().firmante_nombre" (input)="set('firmante_nombre', $event)" />
            </label>
            <label class="flex flex-col gap-1 text-caption text-on-surface-variant">
              C.C.
              <input [class]="field + ' font-mono'" maxlength="30" inputmode="numeric" [disabled]="!canManage()"
                [value]="form().firmante_identificacion" (input)="set('firmante_identificacion', $event)" />
            </label>
            <label class="flex flex-col gap-1 text-caption text-on-surface-variant">
              T.P. (opcional)
              <input [class]="field + ' font-mono'" maxlength="60" [disabled]="!canManage()"
                [value]="form().firmante_tarjeta_profesional ?? ''" (input)="set('firmante_tarjeta_profesional', $event)" />
            </label>
          </div>

          @if (error()) {
            <p class="m-0 text-caption text-error" role="alert">{{ error() }}</p>
          }
          @if (canManage()) {
            <div class="flex items-center gap-3">
              <button
                type="submit"
                class="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary font-label-default border-0 cursor-pointer disabled:opacity-50"
                [disabled]="saving() || !valid()"
              >
                {{ saving() ? 'Guardando…' : 'Guardar firma' }}
              </button>
              @if (!valid()) {
                <span class="text-caption text-on-surface-variant">Completa entidad, NIT, nombre y C.C.</span>
              }
            </div>
          } @else {
            <p class="m-0 text-caption text-on-surface-variant">Solo un administrador puede modificar estos datos.</p>
          }
        </form>
      }
    </section>
  `,
})
export class ResponseProfileCard implements OnInit {
  private readonly toast = inject(ToastService);

  readonly canManage = input(false);

  readonly field = FIELD;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly configured = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly form = signal<ResponseProfileIn>({ ...EMPTY });

  readonly valid = computed(() =>
    (Object.keys(LIMITS) as Campo[]).every((k) => {
      const len = (this.form()[k] ?? '').trim().length;
      const [min, max] = LIMITS[k];
      return len >= min && len <= max;
    }),
  );

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    try {
      const p = await responseProfileApi.get();
      this.form.set({
        entidad_nombre: p.entidad_nombre,
        entidad_nit: p.entidad_nit,
        firmante_nombre: p.firmante_nombre,
        firmante_identificacion: p.firmante_identificacion,
        firmante_tarjeta_profesional: p.firmante_tarjeta_profesional ?? '',
      });
      this.configured.set(true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        this.configured.set(false);
      } else {
        this.loadError.set(errorText(e instanceof ApiError ? e.code : null));
      }
    } finally {
      this.loading.set(false);
    }
  }

  set(campo: Campo, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.form.update((f) => ({ ...f, [campo]: value }));
  }

  async save(event: Event): Promise<void> {
    event.preventDefault();
    if (this.saving() || !this.valid()) return;
    this.saving.set(true);
    this.error.set(null);
    const f = this.form();
    try {
      await responseProfileApi.save({
        entidad_nombre: f.entidad_nombre.trim(),
        entidad_nit: f.entidad_nit.trim(),
        firmante_nombre: f.firmante_nombre.trim(),
        firmante_identificacion: f.firmante_identificacion.trim(),
        firmante_tarjeta_profesional: f.firmante_tarjeta_profesional?.trim() || null,
      });
      this.configured.set(true);
      this.toast.show('Firma guardada');
    } catch (e) {
      this.error.set(
        e instanceof ApiError && e.status === 403
          ? 'No tienes permisos para modificar estos datos.'
          : errorText(e instanceof ApiError ? e.code : null),
      );
    } finally {
      this.saving.set(false);
    }
  }
}
