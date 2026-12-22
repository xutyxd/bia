import { DatePipe } from '@angular/common';
import { Component, computed, inject, model, signal } from '@angular/core';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84_TABLE } from '@xutyxd/shell-84/table';

import { MeSessions, Session } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { ConfirmService } from '@common/services/confirm.service';

import { toDevice } from '../../functions/to-device.function';

/** Where the user is logged in, and how to log out from there */
@Component({
    selector: 'app-account-sessions',
    imports: [...S84_CARD, ...S84_TABLE, DatePipe, S84Alert, S84Badge, S84Button, S84Icon, TranslocoPipe],
    templateUrl: './account-sessions.html',
    styleUrl: './account-sessions.scss',
})
export class AccountSessions {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly transloco = inject(TranslocoService);

    /** null when they could not be loaded */
    public readonly sessions = model.required<MeSessions | null>();

    protected readonly rows = computed(() => {
        const sessions = this.sessions();

        return sessions ? [this.toRow(sessions.current, true), ...sessions.others.map((item) => this.toRow(item))] : [];
    });

    protected readonly columns = ['id', 'device', 'issued', 'status', 'action'];

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    private toRow({ id, devices, authenticatedAt }: Session, current = false) {
        // The last one is the most recent
        const { ipAddress, location, userAgent } = devices.at(-1) ?? {};

        return {
            id,
            /** Short form of the id, enough to tell sessions apart */
            code: `ses_${id.slice(0, 8)}`,
            current,
            authenticatedAt,
            device: toDevice(userAgent),
            place: [ipAddress, location].filter(Boolean).join(' · '),
        };
    }

    /** Runs an action and loads the list again, only one at a time */
    private async run(action?: () => Promise<void>) {
        this.busy.set(true);
        this.error.set(undefined);

        try {
            await action?.();
            this.sessions.set(await this.authApi.me.sessions());
        } catch {
            this.error.set(this.transloco.translate('common.action_error'));
        } finally {
            this.busy.set(false);
        }
    }

    protected async reload() {
        await this.run();
    }

    protected async revoke(id: string) {
        await this.run(() => this.authApi.me.revokeSession(id));
    }

    protected async revokeOthers() {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('account.sessions.revoke_others'),
            message: this.transloco.translate('account.sessions.revoke_others_confirm'),
            confirm: this.transloco.translate('account.sessions.revoke_others'),
        });

        if (confirmed) {
            await this.run(() => this.authApi.me.revokeOtherSessions());
        }
    }
}
