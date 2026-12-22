import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Alert } from '@xutyxd/shell-84/alert';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84Checkbox } from '@xutyxd/shell-84/checkbox';

import { OAuth2ConsentRequest, OAuth2Redirect } from '@package';

import { CommonTokens } from '@common/common.tokens';
import { Deck } from '@common/components/deck/deck';
import { ErrorTextService } from '@common/services/error-text.service';
import { NavigationService } from '@common/services/navigation.service';

import { clientName } from '../../functions/client-name.function';
import { IOAuth2State } from '../../interfaces/oauth2-state.interface';
import { OAuth2Tokens } from '../../oauth2.tokens';

import { OAuth2Failure } from '../oauth2-failure/oauth2-failure';

/** Scopes with a text in es.json. Any other one is shown as it is */
const KNOWN_SCOPES = ['openid', 'offline', 'offline_access', 'email', 'profile'];

/** Without it the application can not know who logged in: it is not optional */
const REQUIRED_SCOPE = 'openid';

/** An application asks for access to the account: the user chooses what to grant, or denies it */
@Component({
    selector: 'app-oauth2-consent-page',
    imports: [Deck, OAuth2Failure, S84Alert, S84Button, S84Checkbox, TranslocoPipe],
    templateUrl: './oauth2-consent-page.html',
    styleUrl: './oauth2-consent-page.scss',
})
export class OAuth2ConsentPage {
    private readonly route = inject(ActivatedRoute);
    private readonly authApi = inject(CommonTokens.AUTH_API);
    private readonly navigationService = inject(NavigationService);
    private readonly errorTextService = inject(ErrorTextService);

    private readonly state: IOAuth2State<OAuth2ConsentRequest> = this.route.snapshot.data[OAuth2Tokens.STATE];

    public readonly request = signal(this.state.request);
    public readonly status = signal(this.state.status);

    protected readonly client = computed(() => {
        const request = this.request();

        return request && { ...request.client, name: clientName(request.client) };
    });

    /** `CONSENT-DECK // CLIENT web-app`: the id of the client, as Hydra knows it (the start of a generated one) */
    protected readonly code = computed(() => {
        const id = this.request()?.client.clientId ?? '';

        return `CONSENT-DECK // CLIENT ${id.length > 12 ? id.slice(0, 8).toUpperCase() : id}`;
    });

    protected readonly scopes = computed(() =>
        (this.request()?.requestedScopes ?? []).map((scope) => ({
            scope,
            known: KNOWN_SCOPES.includes(scope),
            required: scope === REQUIRED_SCOPE,
        })),
    );

    /** Everything is granted until the user unchecks it */
    protected readonly granted = signal<string[]>(this.state.request?.requestedScopes ?? []);
    protected readonly remember = signal(true);

    protected readonly busy = signal(false);
    protected readonly error = signal<string | undefined>(undefined);

    protected toggle(scope: string, checked: boolean) {
        this.granted.update((granted) => (checked ? [...granted, scope] : granted.filter((item) => item !== scope)));
    }

    /** Hydra answers where to go: back to the application, with a code or with the error */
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
        const { challenge } = this.request()!;

        await this.finish(() =>
            this.authApi.oauth2.consent.accept({
                challenge,
                grantScope: this.granted(),
                remember: this.remember(),
            }),
        );
    }

    protected async reject() {
        await this.finish(() => this.authApi.oauth2.consent.reject(this.request()!.challenge));
    }
}
