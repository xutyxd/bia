import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlCopyButton } from '@litline/design/clipboard';
import { LlDialogActions, LlDialogClose, LlDialogContent, LlDialogHeader, LlDialogTitle, LL_DIALOG_DATA } from '@litline/design/dialog';


import { IJsonDialogData } from './json-dialog-data.interface';

/** A value as JSON, to read or copy */
@Component({
    selector: 'app-json-dialog',
    imports: [
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader, LlDialogTitle,
        LlCopyButton,
        TranslocoPipe,
    ],
    templateUrl: './json-dialog.html',
    styleUrl: './json-dialog.scss',
})
export class JsonDialog {
    protected readonly data = inject<IJsonDialogData>(LL_DIALOG_DATA);
    protected readonly json = JSON.stringify(this.data.value, null, 2);
}
