import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { OAuth2Failure } from './oauth2-failure';

describe('OAuth2Failure', () => {
    const render = async (status: number) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(),
                { provide: Router, useValue: { url: '/oauth2/login?login_challenge=c' } },
            ],
        });
        const fixture = TestBed.createComponent(OAuth2Failure);
        fixture.componentRef.setInput('status', status);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    describe('OAuth2Failure instance', () => {
        it('should send back to the application when the request expired', async () => {
            const element = await render(404);

            expect(element.querySelector('h1')?.textContent).toBe('Esta solicitud ya no es válida');
            expect(element.querySelector('a')).toBeNull();
        });

        it('should tell when the request is of another account', async () => {
            const element = await render(403);

            expect(element.querySelector('h1')?.textContent).toBe('Esta solicitud es de otra cuenta');
        });

        it('should offer to try again other errors', async () => {
            const element = await render(500);

            expect(element.querySelector('h1')?.textContent).toBe('Algo ha ido mal');
            expect(element.querySelector('a')?.getAttribute('href')).toBe('/oauth2/login?login_challenge=c');
        });
    });
});
