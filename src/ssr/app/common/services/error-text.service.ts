import { inject, Injectable } from '@angular/core';

import { TranslocoService } from '@jsverse/transloco';

import { BiaApiError } from '@package';

/** Text to show when an action fails */
@Injectable({ providedIn: 'root' })
export class ErrorTextService {
    private readonly transloco = inject(TranslocoService);

    public get(error: unknown): string {
        if (!(error instanceof BiaApiError)) {
            return this.transloco.translate('common.action_error');
        }

        const { status, reason } = error;

        if (status === 403) {
            return this.transloco.translate('common.forbidden_error');
        }

        if (status === 409) {
            return this.transloco.translate('common.conflict_error');
        }

        // Kratos explains what is wrong with the data, in English
        if (status === 400 && reason) {
            return reason;
        }

        return this.transloco.translate('common.action_error');
    }
}
