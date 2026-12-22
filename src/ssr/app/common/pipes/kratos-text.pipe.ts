import { inject, Pipe, PipeTransform } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { FlowMessage } from '@package';

/**
 * Translates a Kratos message by its id, falling back to the text Kratos sends (english).
 * Labels of traits come from the identity schema without an id of their own: they use the name of the field.
 */
@Pipe({ name: 'kratosText' })
export class KratosTextPipe implements PipeTransform {
    private readonly transloco = inject(TranslocoService);

    transform(message: FlowMessage | undefined, name = ''): string {
        const translation = this.transloco.getTranslation(this.transloco.getActiveLang());
        const keys = [name, `kratos.${message?.id}`];
        const key = keys.find((k) => k && translation[k]);

        return key ? this.transloco.translate(key, message?.context) : message?.text || name;
    }
}
