import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlCopyButton } from '@litline/design/clipboard';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle, LL_DIALOG_DATA } from '@litline/design/dialog';

import { RecoveryCode } from '@package';

@Component({
    selector: 'app-recovery-code-dialog',
    imports: [LlButton, LlCopyButton, LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle, DatePipe, TranslocoPipe],
    templateUrl: './recovery-code-dialog.html',
    styleUrl: './recovery-code-dialog.scss',
})
export class RecoveryCodeDialog {
    protected readonly recovery = inject<RecoveryCode>(LL_DIALOG_DATA);
}
