import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84CopyButton } from '@xutyxd/shell-84/clipboard';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle, S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';


import { IClientSecret } from '../../interfaces/client-secret.interface';

/** Hydra keeps only a hash of the secret: this is the only time it can be read */
@Component({
    selector: 'app-client-secret-dialog',
    imports: [
        S84Button,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader, S84DialogTitle,
        S84Alert,
        S84CopyButton,
        TranslocoPipe,
    ],
    templateUrl: './client-secret-dialog.html',
    styleUrl: './client-secret-dialog.scss',
})
export class ClientSecretDialog {
    protected readonly data = inject<IClientSecret>(S84_DIALOG_DATA);
}
