import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlAlert } from '@litline/design/alert';
import { LlButton } from '@litline/design/button';
import { LlCopyButton } from '@litline/design/clipboard';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle, LL_DIALOG_DATA } from '@litline/design/dialog';


import { IClientSecret } from '../../interfaces/client-secret.interface';

/** Hydra keeps only a hash of the secret: this is the only time it can be read */
@Component({
    selector: 'app-client-secret-dialog',
    imports: [
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader, LlDialogTitle,
        LlAlert,
        LlCopyButton,
        TranslocoPipe,
    ],
    templateUrl: './client-secret-dialog.html',
    styleUrl: './client-secret-dialog.scss',
})
export class ClientSecretDialog {
    protected readonly data = inject<IClientSecret>(LL_DIALOG_DATA);
}
