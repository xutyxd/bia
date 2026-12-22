import { Component, inject } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84CopyButton } from '@xutyxd/shell-84/clipboard';
import { S84DialogActions, S84DialogClose, S84DialogContent, S84DialogHeader, S84DialogTitle, S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';


import { IJsonDialogData } from './json-dialog-data.interface';

/** A value as JSON, to read or copy */
@Component({
    selector: 'app-json-dialog',
    imports: [
        S84Button,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader, S84DialogTitle,
        S84CopyButton,
        TranslocoPipe,
    ],
    templateUrl: './json-dialog.html',
    styleUrl: './json-dialog.scss',
})
export class JsonDialog {
    protected readonly data = inject<IJsonDialogData>(S84_DIALOG_DATA);
    protected readonly json = JSON.stringify(this.data.value, null, 2);
}
