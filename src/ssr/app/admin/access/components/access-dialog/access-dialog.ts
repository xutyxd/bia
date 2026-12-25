import { DialogRef } from '@angular/cdk/dialog';
import { Component, computed, inject, signal } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Button } from '@xutyxd/shell-84/button';
import { S84Checkbox } from '@xutyxd/shell-84/checkbox';
import {
    S84_DIALOG_DATA,
    S84DialogActions,
    S84DialogClose,
    S84DialogContent,
    S84DialogHeader,
    S84DialogTitle,
} from '@xutyxd/shell-84/dialog';

import { Access, AccessAreaName, AccessIdentity, AccessLevels as Levels, AccessUpdate } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ErrorTextService } from '@common/services/error-text.service';

import { MeService } from '../../../services/me.service';

import { highestLevel } from '../../functions/highest-level.function';
import { toPeople } from '../../functions/to-people.function';
import { IAccessPerson } from '../../interfaces/access-person.interface';

import { AccessLevels, IProfileLevel } from '../access-levels/access-levels';
import { AccessPicker } from '../access-picker/access-picker';

export interface IAccessDialogData {
    access: Access;
    /** Without it, the first thing is choosing who */
    identity?: AccessIdentity;
}

/** What a person can do in the administration. Closes with true when something changed */
@Component({
    selector: 'app-access-dialog',
    imports: [
        AccessLevels,
        AccessPicker,
        S84Button,
        S84Checkbox,
        S84DialogActions,
        S84DialogClose,
        S84DialogContent,
        S84DialogHeader,
        S84DialogTitle,
        TranslocoPipe,
    ],
    templateUrl: './access-dialog.html',
    styleUrl: './access-dialog.scss',
})
export class AccessDialog {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly dialogRef = inject<DialogRef<boolean>>(DialogRef);
    private readonly errorTextService = inject(ErrorTextService);
    protected readonly admin = inject(MeService).admin;
    protected readonly data = inject<IAccessDialogData>(S84_DIALOG_DATA);

    /** As it is in Keto */
    protected readonly person = signal<IAccessPerson | undefined>(undefined);
    protected readonly levels = signal<Levels>({});
    protected readonly profiles = signal<string[]>([]);

    /** The highest level the chosen profiles give in each area */
    protected readonly profileLevels = computed(() => {
        const given: Partial<Record<AccessAreaName, IProfileLevel>> = {};

        for (const { name, levels } of this.data.access.profiles) {
            if (this.profiles().includes(name)) {
                for (const [area, value] of Object.entries(levels) as [AccessAreaName, Levels[AccessAreaName]][]) {
                    const level = highestLevel([value]);

                    if (level && highestLevel([level, given[area]?.level]) !== given[area]?.level) {
                        given[area] = { profile: name, level };
                    }
                }
            }
        }

        return given;
    });

    protected readonly saving = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    constructor() {
        if (this.data.identity) {
            this.pick(this.data.identity);
        }
    }

    /** Who already has something is edited, not started again */
    protected pick(identity: AccessIdentity) {
        const person = toPeople(this.data.access).find((known) => known.identity.id === identity.id) ?? {
            identity,
            levels: {},
            profiles: [],
        };

        this.person.set(person);
        this.levels.set(person.levels);
        this.profiles.set(person.profiles);
    }

    protected toggleProfile(name: string, checked: boolean) {
        this.profiles.update((profiles) => [...profiles.filter((profile) => profile !== name), ...(checked ? [name] : [])]);
    }

    /** Only what is different: the rest may have been changed by someone else meanwhile */
    private changes({ levels, profiles }: IAccessPerson): AccessUpdate {
        const changed = Object.entries(this.levels()).filter(
            ([area, level]) => level !== (levels[area as AccessAreaName] ?? 'none'),
        );
        const sameProfiles =
            profiles.length === this.profiles().length && profiles.every((name) => this.profiles().includes(name));

        return {
            ...(changed.length && { levels: Object.fromEntries(changed) }),
            ...(!sameProfiles && { profiles: this.profiles() }),
        };
    }

    protected async save(event: Event) {
        event.preventDefault();

        const person = this.person();

        if (!person || this.saving()) {
            return;
        }

        const changes = this.changes(person);

        if (!Object.keys(changes).length) {
            this.dialogRef.close(false);
            return;
        }

        this.saving.set(true);
        this.error.set(undefined);

        try {
            await this.authApi.admin.access.update(person.identity.id, changes);
            this.dialogRef.close(true);
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.saving.set(false);
        }
    }
}
