import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { IOAuth2State } from '../../interfaces/oauth2-state.interface';

import { OAuth2LoginPage } from './oauth2-login-page';

describe('OAuth2LoginPage', () => {
    const render = async (state: IOAuth2State<unknown>) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { data: { state } } } },
            ],
        });
        const fixture = TestBed.createComponent(OAuth2LoginPage);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    describe('OAuth2LoginPage instance', () => {
        it('should send back to the application when the request expired', async () => {
            const element = await render({ request: null, status: 404 });

            expect(element.querySelector('h1')?.textContent).toBe('Esta solicitud ya no es válida');
        });

        it('should offer to try again when the request is valid but the server failed', async () => {
            const element = await render({ request: { challenge: 'c' }, status: 200 });

            expect(element.querySelector('h1')?.textContent).toBe('Algo ha ido mal');
            expect(element.querySelector('a')?.textContent?.trim()).toBe('Reintentar');
        });
    });
});
