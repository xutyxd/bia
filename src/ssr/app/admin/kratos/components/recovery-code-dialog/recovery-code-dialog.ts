import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle, S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { RecoveryCode } from '@package';

@Component({
    selector: 'app-recovery-code-dialog',
    imports: [S84Button, S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle, DatePipe, TranslocoPipe],
    templateUrl: './recovery-code-dialog.html',
    styleUrl: './recovery-code-dialog.scss',
})
export class RecoveryCodeDialog {
    protected readonly recovery = inject<RecoveryCode>(S84_DIALOG_DATA);
}
