import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LL_CARD } from '@litline/design/card';
import { LlDialog } from '@litline/design/dialog';
import { LlIcon } from '@litline/design/icon';
import { LlTab, LlTabGroup } from '@litline/design/tabs';
import { LlTag } from '@litline/design/tag';

import { AccessArea, AccessIdentity, AccessLevel, AccessLevels, AccessProfile } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Loading } from '@common/components/loading/loading';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { MeService } from '../../../services/me.service';

import { toPeople } from '../../functions/to-people.function';

import { AccessDialog, IAccessDialogData } from '../access-dialog/access-dialog';
import { AccessHolder } from '../access-holder/access-holder';
import { IProfileDialogData, ProfileDialog } from '../profile-dialog/profile-dialog';

/**
 * Who can use each part of the administration, in words: every area is there although nobody has it.
 * Who is not an administrator only sees the areas it can give access to
 */
@Component({
    selector: 'app-access-page',
    imports: [
        LlTag,
        Loading,
        AccessHolder,
        RouterLink,
        LlButton,
        ...LL_CARD,
        LlIcon,
        LlTab,
        LlTabGroup,
        TranslocoPipe,
    ],
    templateUrl: './access-page.html',
    styleUrl: './access-page.scss',
})
export class AccessPage {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(LlDialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly meService = inject(MeService);
    private readonly transloco = inject(TranslocoService);

    protected readonly admin = this.meService.admin;
    protected readonly canViewTuples = computed(() => this.meService.can('tuples:view'));

    protected readonly resource = resource({ loader: () => this.authApi.admin.access.get() });
    protected readonly access = computed(() => (this.resource.hasValue() ? this.resource.value() : undefined));
    protected readonly people = computed(() => {
        const access = this.access();

        return access ? toPeople(access) : [];
    });

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected holders({ grants }: AccessArea, level: AccessLevel) {
        return grants.filter((grant) => grant.level === level).map(({ holder }) => holder);
    }

    /** In the order of the areas */
    protected entries(levels: AccessLevels) {
        return (this.access()?.areas ?? []).flatMap(({ area }) => {
            const level = levels[area];

            return level && level !== 'none' ? [{ area, level }] : [];
        });
    }

    protected edit(identity?: AccessIdentity) {
        this.dialog
            .open<boolean, IAccessDialogData>(AccessDialog, {
                data: { access: this.access()!, identity },
                width: '820px',
            })
            .closed.subscribe((changed) => changed && this.resource.reload());
    }

    protected editProfile(profile?: AccessProfile) {
        this.dialog
            .open<boolean, IProfileDialogData>(ProfileDialog, {
                data: { access: this.access()!, profile },
                width: '820px',
            })
            .closed.subscribe((changed) => changed && this.resource.reload());
    }

    protected async deleteProfile({ name, members }: AccessProfile) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.access.profile_delete'),
            message: this.transloco.translate('admin.access.profile_delete_confirm', { name, count: members.length }),
            confirm: this.transloco.translate('admin.access.profile_delete'),
        });

        if (confirmed) {
            this.busy.set(true);
            this.error.set(undefined);

            try {
                await this.authApi.admin.access.deleteProfile(name);
                this.resource.reload();
            } catch (error) {
                this.error.set(this.errorTextService.get(error));
            } finally {
                this.busy.set(false);
            }
        }
    }
}
