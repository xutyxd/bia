import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LlButtonToggle, LlButtonToggleGroup } from '@litline/design/button-toggle';
import { LlOption } from '@litline/design/core';
import {
    LL_DIALOG_DATA,
    LlDialogActions,
    LlDialogClose,
    LlDialogContent,
    LlDialogHeader,
    LlDialogTitle,
} from '@litline/design/dialog';
import { LlFormField, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';
import { LlSelect } from '@litline/design/select';

import { IdentityPicker } from '@admin/components/identity-picker/identity-picker';

import { IGraphRef } from '../../interfaces/relation-graph.interface';
import { KetoNamespacesService } from '../../services/keto-namespaces.service';
import { MeService } from '../../../services/me.service';

export interface IGraphNodeDialogData {
    /** What is done with the node, for the texts: put it on the table or look around it */
    action: 'add' | 'isolate';
}

/** Chooses an object, an identity or any other subject id, whether the graph has it or not */
@Component({
    selector: 'app-graph-node-dialog',
    imports: [
        FormsModule,
        IdentityPicker,
        LlButton,
        LlButtonToggle,
        LlButtonToggleGroup,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader,
        LlDialogTitle,
        LlFormField,
        LlInput,
        LlLabel,
        LlOption,
        LlSelect,
        TranslocoPipe,
    ],
    templateUrl: './graph-node-dialog.html',
    styleUrl: './graph-node-dialog.scss',
})
export class GraphNodeDialog {
    private readonly ketoNamespacesService = inject(KetoNamespacesService);
    private readonly dialogRef = inject<DialogRef<IGraphRef>>(DialogRef);
    protected readonly data = inject<IGraphNodeDialogData>(LL_DIALOG_DATA);

    /** Without permission to see identities, their id has to be written */
    protected readonly searchable = inject(MeService).can('identities:view');
    protected readonly namespaces = computed(() => this.ketoNamespacesService.namespaces().map(({ name }) => name));

    protected readonly mode = signal<'object' | 'identity' | 'id'>('object');
    protected namespace = '';
    protected name = '';

    protected choose(name: string) {
        this.dialogRef.close({ name });
    }

    protected save(event: Event) {
        event.preventDefault();

        const [namespace, name] = [this.namespace.trim(), this.name.trim()];

        if (this.mode() === 'id' && name) {
            this.choose(name);
        } else if (this.mode() === 'object' && namespace && name) {
            this.dialogRef.close({ namespace, name });
        }
    }
}
