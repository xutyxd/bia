import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { Translation, TranslocoService } from '@jsverse/transloco';

export const translationResolver: ResolveFn<Translation> = () => {
    const transloco = inject(TranslocoService);

    return transloco.load(transloco.getActiveLang());
};
