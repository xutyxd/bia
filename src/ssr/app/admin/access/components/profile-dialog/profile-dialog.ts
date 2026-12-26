import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import {
    LL_DIALOG_DATA,
    LlDialogActions,
    LlDialogClose,
    LlDialogContent,
    LlDialogHeader,
    LlDialogTitle,
} from '@litline/design/dialog';
import { LlFormField, LlHint, LlLabel } from '@litline/design/form-field';
import { LlInput } from '@litline/design/input';

import { Access, AccessLevels as Levels, AccessProfile } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { toProfileName } from '../../functions/to-profile-name.function';

import { AccessLevels } from '../access-levels/access-levels';

export interface IProfileDialogData {
    access: Access;
    /** Without it, a new one is created */
    profile?: AccessProfile;
}

/** Name and levels of a profile. Closes with true when it is saved */
@Component({
    selector: 'app-profile-dialog',
    imports: [
        AccessLevels,
        FormsModule,
        LlButton,
        LlDialogActions,
        LlDialogClose,
        LlDialogContent,
        LlDialogHeader,
        LlDialogTitle,
        LlFormField,
        LlHint,
        LlInput,
        LlLabel,
        TranslocoPipe,
    ],
    templateUrl: './profile-dialog.html',
    styleUrl: './profile-dialog.scss',
})
export class ProfileDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);
    protected readonly data = inject<IProfileDialogData>(LL_DIALOG_DATA);

    protected readonly text = signal('');
    protected readonly name = computed(() => this.data.profile?.name ?? toProfileName(this.text()));
    protected readonly levels = signal<Levels>(this.data.profile?.levels ?? {});

    /** Saving it would change the other one */
    protected readonly taken = computed(
        () => !this.data.profile && this.data.access.profiles.some(({ name }) => name === this.name()),
    );
    protected readonly ready = computed(
        () => !!this.name() && !this.taken() && Object.values(this.levels()).some((level) => level !== 'none'),
    );

    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected async save(event: Event) {
        event.preventDefault();

        if (!this.ready() || this.saving()) {
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            await this.authApi.admin.access.saveProfile(this.name(), { levels: this.levels() });
            this.dialogRef.close(true);
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.saving.set(false);
        }
    }
}
