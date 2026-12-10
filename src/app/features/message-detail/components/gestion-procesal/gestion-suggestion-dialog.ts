import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  GESTION_PLANTILLA_LABEL,
  type GestionPlantilla,
  type GestionSuggestion,
} from '../../../../core/api/types';
import { DialogShell } from '../../../../shared/components/dialog-shell/dialog-shell';
import { BTN } from '../../../../shared/ui/ui-classes';

/** Aviso antes de enviar cuando la IA ve en la observación otro tipo de respuesta que el marcado. */
@Component({
  selector: 'app-gestion-suggestion-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogShell],
  template: `
    <app-dialog-shell title="La IA sugiere otro tipo de respuesta" width="sm" (closed)="cancelled.emit()">
      <div class="flex flex-col gap-2 text-body-default text-on-surface max-w-[60ch]">
        <p class="m-0">
          Marcaste <strong>{{ labels[chosen()] }}</strong>, pero según la observación la IA sugiere
          <strong>{{ suggestedLabel() }}</strong>.
        </p>
        <p class="m-0 text-body-compact text-on-surface-variant">{{ suggestion().motivo }}</p>
        <p class="m-0 text-body-compact text-on-surface-variant">Se enviará con el tipo que elijas.</p>
      </div>
      <ng-container dialog-actions>
        <button type="button" [class]="btn.quiet" (click)="cancelled.emit()">Revisar</button>
        @if (alternative(); as alt) {
          <button type="button" [class]="btn.outline" (click)="confirmed.emit(alt)">
            Usar {{ labels[alt] }}
          </button>
        }
        <button type="button" data-autofocus [class]="btn.primary" (click)="confirmed.emit(chosen())">
          Enviar como {{ labels[chosen()] }}
        </button>
      </ng-container>
    </app-dialog-shell>
  `,
})
export class GestionSuggestionDialog {
  readonly chosen = input.required<GestionPlantilla>();
  readonly suggestion = input.required<GestionSuggestion>();
  /** La plantilla con que se envía. */
  readonly confirmed = output<GestionPlantilla>();
  readonly cancelled = output<void>();

  readonly labels = GESTION_PLANTILLA_LABEL;
  readonly btn = BTN;

  readonly alternative = computed(() => {
    const p = this.suggestion().plantilla;
    return p === 'ninguna' ? null : p;
  });
  readonly suggestedLabel = computed(() => {
    const p = this.suggestion().plantilla;
    return p === 'ninguna' ? 'que la observación no permite contestar con ninguna de las dos' : this.labels[p];
  });
}
