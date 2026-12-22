import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Button } from '@xutyxd/shell-84/button';

import { OAuth2LogoutRequest, OAuth2Redirect } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Deck } from '@common/components/deck/deck';
import { ErrorTextService } from '@common/services/error-text.service';
import { NavigationService } from '@common/services/navigation.service';

import { clientName } from '../../functions/client-name.function';
import { IOAuth2State } from '../../interfaces/oauth2-state.interface';
import { OAuth2Tokens } from '../../oauth2.tokens';

import { OAuth2Failure } from '../oauth2-failure/oauth2-failure';

/** Any page can send the browser to the logout of Hydra: the user confirms it, so nobody is logged out by surprise */
@Component({
    selector: 'app-oauth2-logout-page',
    imports: [Deck, OAuth2Failure, S84Alert, S84Button, TranslocoPipe],
    templateUrl: './oauth2-logout-page.html',
    styleUrl: '../oauth2-consent-page/oauth2-consent-page.scss',
})
export class OAuth2LogoutPage {
    private readonly route = inject(ActivatedRoute);
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly navigationService = inject(NavigationService);
    private readonly errorTextService = inject(ErrorTextService);

    private readonly state: IOAuth2State<OAuth2LogoutRequest> = this.route.snapshot.data[OAuth2Tokens.STATE];

    public readonly request = signal(this.state.request);
    public readonly status = signal(this.state.status);

    protected readonly client = computed(() => {
        const client = this.request()?.client;

        return client && clientName(client);
    });

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    private async finish(action: () => Promise<OAuth2Redirect>) {
        this.busy.set(true);
        this.error.set(undefined);

        try {
            const { redirectTo } = await action();
            this.navigationService.toServer(redirectTo);
        } catch (error) {
            this.error.set(this.errorTextService.get(error));
            this.busy.set(false);
        }
    }

    protected async accept() {
        await this.finish(() => this.authApi.oauth2.logout.accept(this.request()!.challenge));
    }

    protected async reject() {
        await this.finish(() => this.authApi.oauth2.logout.reject(this.request()!.challenge));
    }
}
