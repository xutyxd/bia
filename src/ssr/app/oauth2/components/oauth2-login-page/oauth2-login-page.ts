import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { OAuth2LoginRequest } from '@package';

import { IOAuth2State } from '../../interfaces/oauth2-state.interface';
import { OAuth2Tokens } from '../../oauth2.tokens';

import { OAuth2Failure } from '../oauth2-failure/oauth2-failure';

/**
 * The server accepts the login, or sends to the one of Kratos, without showing anything:
 * Angular only renders this screen when that failed.
 */
@Component({
    selector: 'app-oauth2-login-page',
    imports: [OAuth2Failure],
    template: '<app-oauth2-failure [status]="status()" />',
})
export class OAuth2LoginPage {
    private readonly route = inject(ActivatedRoute);

    private readonly state: IOAuth2State<OAuth2LoginRequest> = this.route.snapshot.data[OAuth2Tokens.STATE];

    /** Even when Hydra knows the request, the server could not finish it: it is worth trying again */
    public readonly status = signal(this.state.request ? 500 : this.state.status);
}
