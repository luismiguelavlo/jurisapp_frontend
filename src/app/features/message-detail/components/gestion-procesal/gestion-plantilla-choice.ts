import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { GESTION_PLANTILLA_LABEL, type GestionPlantilla } from '../../../../core/api/types';

/** Radio obligatorio con la plantilla de la contestación al juzgado (SPEC 27). Lo marcado manda sobre la IA. */
@Component({
  selector: 'app-gestion-plantilla-choice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset class="m-0 p-0 border-0 flex flex-col gap-1.5" [disabled]="disabled()">
      <legend class="p-0 mb-1 text-label-compact font-semibold text-on-surface">
        Tipo de respuesta <span class="text-error" aria-hidden="true">*</span>
      </legend>
      <div class="flex flex-col sm:flex-row gap-2">
        @for (option of options; track option) {
          <label
            class="flex items-center gap-2 rounded-md border px-3 py-2 text-body-compact text-on-surface cursor-pointer"
            [class]="value() === option ? 'border-primary bg-primary-fixed/30' : 'border-outline-variant'"
          >
            <input
              type="radio"
              name="gestion-plantilla"
              class="accent-primary"
              [value]="option"
              [checked]="value() === option"
              (change)="changed.emit(option)"
            />
            {{ labels[option] }}
          </label>
        }
      </div>
      @if (error()) {
        <span class="text-caption text-error">Marca el tipo de respuesta.</span>
      }
    </fieldset>
  `,
})
export class GestionPlantillaChoice {
  readonly value = input<GestionPlantilla | null>(null);
  readonly disabled = input(false);
  readonly error = input(false);
  readonly changed = output<GestionPlantilla>();

  readonly options: GestionPlantilla[] = ['hecho_superado', 'falta_legitimacion_pasiva'];
  readonly labels = GESTION_PLANTILLA_LABEL;
}
