import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { TranslocoService } from '@jsverse/transloco';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { IConfirmDialogData } from '../components/confirm-dialog/confirm-dialog-data.interface';

/** Asks before a destructive action (revoke, delete...) */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
    private readonly dialog = inject(S84Dialog);
    private readonly transloco = inject(TranslocoService);

    public async ask({ title, message, confirm }: IConfirmDialogData): Promise<boolean> {
        const confirmed = this.dialog.confirm({
            label: this.transloco.translate('common.confirm_label'),
            title,
            message,
            confirmText: confirm,
            cancelText: this.transloco.translate('common.cancel'),
            color: 'error',
        });

        return firstValueFrom(confirmed, { defaultValue: false });
    }
}
