import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { BiaApiError, OAuth2LogoutRequest } from '@package';

import { NavigationService } from '@common/services/navigation.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { textOf } from '@mocks/text.mock';

import { IOAuth2State } from '../../interfaces/oauth2-state.interface';

import { OAuth2LogoutPage } from './oauth2-logout-page';

describe('OAuth2LogoutPage', () => {
    const authApi = getAuthApi();
    const navigationService = { toServer: vi.fn() };
    const render = async (state: IOAuth2State<OAuth2LogoutRequest>) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(authApi),
                { provide: NavigationService, useValue: navigationService },
                { provide: ActivatedRoute, useValue: { snapshot: { data: { state } } } },
            ],
        });
        const fixture = TestBed.createComponent(OAuth2LogoutPage);
        await fixture.whenStable();

        return { fixture, element: fixture.nativeElement as HTMLElement };
    };
    const click = async (element: HTMLElement, text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)!.click();
        await new Promise((resolve) => setTimeout(resolve));
    };

    beforeEach(() => {
        authApi.oauth2.logout.accept.mockReset();
        authApi.oauth2.logout.reject.mockReset();
        navigationService.toServer.mockReset();
    });

    describe('OAuth2LogoutPage instance', () => {
        it('should explain that the request expired', async () => {
            const { element } = await render({ request: null, status: 404 });

            expect(element.querySelector('h1')?.textContent).toBe('Esta solicitud ya no es válida');
        });

        it('should ask without saying who when nobody asked', async () => {
            const { element } = await render({ request: { challenge: 'c', rpInitiated: false }, status: 200 });

            expect(element.querySelector('p')?.textContent?.trim()).toBe(
                'Cerrarás tu sesión en este navegador y en las aplicaciones que la usan.',
            );
        });

        it('should say which application asks', async () => {
            const request = { challenge: 'c', rpInitiated: true, client: { clientId: 'portal', clientName: 'Portal' } };

            const { element } = await render({ request, status: 200 });

            expect(element.querySelector('p')?.textContent).toContain('Portal quiere cerrar tu sesión.');
        });
    });

    describe('OAuth2LogoutPage accept', () => {
        it('should stay and explain why it failed', async () => {
            authApi.oauth2.logout.accept.mockRejectedValue(new BiaApiError(500));
            const { fixture, element } = await render({ request: { challenge: 'c', rpInitiated: false }, status: 200 });

            await click(element, 'Cerrar sesión');
            await fixture.whenStable();

            expect(element.querySelector('[role=alert]')).not.toBeNull();
            expect(navigationService.toServer).not.toHaveBeenCalled();
        });

        it('should log out and go where Hydra says', async () => {
            authApi.oauth2.logout.accept.mockResolvedValue({ redirectTo: 'http://hydra/done' });
            const { element } = await render({ request: { challenge: 'c', rpInitiated: false }, status: 200 });

            await click(element, 'Cerrar sesión');

            expect(authApi.oauth2.logout.accept).toHaveBeenCalledWith('c');
            expect(navigationService.toServer).toHaveBeenCalledWith('http://hydra/done');
        });
    });

    describe('OAuth2LogoutPage reject', () => {
        it('should stay logged in', async () => {
            authApi.oauth2.logout.reject.mockResolvedValue({ redirectTo: 'http://auth/' });
            const { element } = await render({ request: { challenge: 'c', rpInitiated: false }, status: 200 });

            await click(element, 'No cerrar sesión');

            expect(authApi.oauth2.logout.reject).toHaveBeenCalledWith('c');
            expect(navigationService.toServer).toHaveBeenCalledWith('http://auth/');
        });
    });
});
