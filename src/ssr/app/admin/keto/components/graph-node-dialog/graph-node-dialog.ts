import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';
import { S84Option } from '@xutyxd/shell-84/core';
import {
    S84_DIALOG_DATA,
    S84DialogActions,
    S84DialogClose,
    S84DialogContent,
    S84DialogHeader,
    S84DialogTitle,
} from '@xutyxd/shell-84/dialog';
import { S84FormField, S84Label } from '@xutyxd/shell-84/form-field';
import { S84Input } from '@xutyxd/shell-84/input';
import { S84Select } from '@xutyxd/shell-84/select';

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
        S84Button,
        S84ButtonToggle,
        S84ButtonToggleGroup,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader,
        S84DialogTitle,
        S84FormField,
        S84Input,
        S84Label,
        S84Option,
        S84Select,
        TranslocoPipe,
    ],
    templateUrl: './graph-node-dialog.html',
    styleUrl: './graph-node-dialog.scss',
})
export class GraphNodeDialog {
    private readonly ketoNamespacesService = inject(KetoNamespacesService);
    private readonly dialogRef = inject<DialogRef<IGraphRef>>(DialogRef);
    protected readonly data = inject<IGraphNodeDialogData>(S84_DIALOG_DATA);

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
