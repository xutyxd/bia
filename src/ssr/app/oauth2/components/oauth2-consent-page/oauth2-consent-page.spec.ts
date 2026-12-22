import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { BiaApiError, OAuth2ConsentRequest } from '@package';

import { NavigationService } from '@common/services/navigation.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { textOf } from '@mocks/text.mock';

import { IOAuth2State } from '../../interfaces/oauth2-state.interface';

import { OAuth2ConsentPage } from './oauth2-consent-page';

describe('OAuth2ConsentPage', () => {
    const authApi = getAuthApi();
    const navigationService = { toServer: vi.fn() };
    const getRequest = (overrides: Partial<OAuth2ConsentRequest> = {}): OAuth2ConsentRequest => ({
        challenge: 'c',
        client: {
            clientId: 'portal',
            clientName: 'Portal',
            logoUri: 'https://portal/logo.png',
            policyUri: 'https://portal/privacy',
        },
        requestedScopes: ['openid', 'email', 'reports:read'],
        requestedAudience: [],
        subject: 'id',
        skip: false,
        ...overrides,
    });
    const render = async (state: IOAuth2State<OAuth2ConsentRequest>) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: NavigationService, useValue: navigationService },
                { provide: ActivatedRoute, useValue: { snapshot: { data: { state } } } },
            ],
        });
        const fixture = TestBed.createComponent(OAuth2ConsentPage);
        await fixture.whenStable();

        return { fixture, element: fixture.nativeElement as HTMLElement };
    };
    const click = async (element: HTMLElement, text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)!.click();
        await new Promise((resolve) => setTimeout(resolve));
    };

    beforeEach(() => {
        authApi.oauth2.consent.accept.mockReset();
        authApi.oauth2.consent.reject.mockReset();
        navigationService.toServer.mockReset();
    });

    describe('OAuth2ConsentPage instance', () => {
        it('should explain why the request can not be shown', async () => {
            const { element } = await render({ request: null, status: 403 });

            expect(element.querySelector('h1')?.textContent).toBe('Esta solicitud es de otra cuenta');
        });

        it('should show who asks and for what', async () => {
            const { element } = await render({ request: getRequest(), status: 200 });

            const labels = [...element.querySelectorAll('.oauth2__scope > span:first-child')].map((label) =>
                label.firstChild?.textContent?.trim(),
            );
            expect(element.querySelector('h1')?.textContent).toBe('Portal quiere acceder a tu cuenta');
            expect(element.querySelector('img')?.getAttribute('src')).toBe('https://portal/logo.png');
            expect(labels).toStrictEqual(['Saber quién eres', 'Ver tu correo electrónico', 'reports:read']);
            expect(element.querySelector<HTMLInputElement>('.oauth2__scopes input')?.disabled).toBe(true);
            expect(element.querySelector('s84-card-actions a')?.getAttribute('href')).toBe('https://portal/privacy');
            expect(element.querySelector('s84-card-header')?.textContent).toContain('CONSENT-DECK // CLIENT portal');
        });

        it('should say when the application asks for nothing, with its id when it has no name', async () => {
            const client = { clientId: 'portal' };

            const { element } = await render({ request: getRequest({ client, requestedScopes: [] }), status: 200 });

            expect(element.querySelector('h1')?.textContent).toBe('portal quiere acceder a tu cuenta');
            expect(element.querySelector('.oauth2__scopes')).toBeNull();
            expect(element.querySelector('s84-card-actions')).toBeNull();
        });
    });

    describe('OAuth2ConsentPage accept', () => {
        it('should stay and explain why it failed', async () => {
            authApi.oauth2.consent.accept.mockRejectedValue(new BiaApiError(500));
            const { fixture, element } = await render({ request: getRequest(), status: 200 });

            await click(element, 'Permitir');
            await fixture.whenStable();

            expect(textOf(element.querySelector('s84-alert'))).toBe('No se ha podido completar la acción.');
            expect(navigationService.toServer).not.toHaveBeenCalled();
        });

        it('should grant what is checked and go back to the application', async () => {
            authApi.oauth2.consent.accept.mockResolvedValue({ redirectTo: 'http://hydra/next' });
            const { fixture, element } = await render({ request: getRequest(), status: 200 });

            // Uncheck the email and do not remember
            element.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[1].click();
            [...element.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].at(-1)!.click();
            await fixture.whenStable();
            await click(element, 'Permitir');

            expect(authApi.oauth2.consent.accept).toHaveBeenCalledWith({
                challenge: 'c',
                grantScope: ['openid', 'reports:read'],
                remember: false,
            });
            expect(navigationService.toServer).toHaveBeenCalledWith('http://hydra/next');
        });
    });

    describe('OAuth2ConsentPage reject', () => {
        it('should deny the access and go back to the application', async () => {
            authApi.oauth2.consent.reject.mockResolvedValue({ redirectTo: 'http://hydra/denied' });
            const { element } = await render({ request: getRequest(), status: 200 });

            await click(element, 'Denegar');

            expect(authApi.oauth2.consent.reject).toHaveBeenCalledWith('c');
            expect(navigationService.toServer).toHaveBeenCalledWith('http://hydra/denied');
        });
    });
});
