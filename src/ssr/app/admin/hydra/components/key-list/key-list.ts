import { Component, computed, inject, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';
import { S84Option } from '@xutyxd/shell-84/core';
import { S84Dialog } from '@xutyxd/shell-84/dialog';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84Select } from '@xutyxd/shell-84/select';

import { JsonWebKey, JsonWebKeyCreate, JsonWebKeySet } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { JsonDialog } from '@common/components/json-dialog/json-dialog';
import { ConfirmService } from '@common/services/confirm.service';
import { ErrorTextService } from '@common/services/error-text.service';

import { KEY_ALGORITHMS } from '../../consts/oauth2-options.const';

import { MeService } from '../../../services/me.service';

/** Keys Hydra signs tokens with. It signs with the newest one, listed first: the others keep verifying what they signed */
@Component({
    selector: 'app-key-list',
    imports: [S84Badge, S84Button, ...S84_CARD, S84Icon, S84Option, S84Select, FormsModule, TranslocoPipe],
    templateUrl: './key-list.html',
    styleUrl: './key-list.scss',
})
export class KeyList {
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly confirmService = inject(ConfirmService);
    private readonly dialog = inject(S84Dialog);
    private readonly errorTextService = inject(ErrorTextService);
    private readonly transloco = inject(TranslocoService);
    private readonly meService = inject(MeService);

    protected readonly canManage = computed(() => this.meService.can('keys:manage'));

    protected readonly keys = resource({ loader: () => this.authApi.admin.hydra.keys.list() });
    protected readonly sets = computed(() => (this.keys.hasValue() ? this.keys.value() : undefined));

    protected readonly algorithms = KEY_ALGORITHMS;
    /** Algorithm of the next key of each set: the one it already uses */
    protected readonly nextAlgorithm: Record<string, JsonWebKeyCreate['alg']> = {};

    protected readonly busy = signal(false);
    protected readonly done = signal<string | undefined>(undefined);
    protected readonly error = signal<string | undefined>(undefined);

    protected algorithm({ set, keys }: JsonWebKeySet) {
        this.nextAlgorithm[set] ??= (keys[0]?.alg as JsonWebKeyCreate['alg']) || 'RS256';

        return this.nextAlgorithm[set];
    }

    private async run(action: () => Promise<unknown>, done: string) {
        this.busy.set(true);
        this.done.set(undefined);
        this.error.set(undefined);

        try {
            await action();
            this.done.set(this.transloco.translate(done));
            this.keys.reload();
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
        } finally {
            this.busy.set(false);
        }
    }

    protected async rotate(keySet: JsonWebKeySet) {
        const alg = this.algorithm(keySet);
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.keys.rotate'),
            message: this.transloco.translate('admin.hydra.keys.rotate_confirm', { set: keySet.set, alg }),
            confirm: this.transloco.translate('admin.hydra.keys.rotate'),
        });

        if (confirmed) {
            await this.run(
                () => this.authApi.admin.hydra.keys.create(keySet.set, { alg, use: 'sig' }),
                'admin.hydra.keys.rotated',
            );
        }
    }

    protected async delete({ set, keys }: JsonWebKeySet, { kid }: JsonWebKey) {
        const confirmed = await this.confirmService.ask({
            title: this.transloco.translate('admin.hydra.keys.delete'),
            message: this.transloco.translate(
                keys.length === 1 ? 'admin.hydra.keys.delete_last_confirm' : 'admin.hydra.keys.delete_confirm',
                { kid },
            ),
            confirm: this.transloco.translate('admin.hydra.keys.delete'),
        });

        if (confirmed) {
            await this.run(() => this.authApi.admin.hydra.keys.delete(set, kid as string), 'admin.hydra.keys.deleted');
        }
    }

    protected show(key: JsonWebKey) {
        this.dialog.open(JsonDialog, { data: { title: key.kid, value: key }, width: '720px' });
    }
}
