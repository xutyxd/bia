import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIntrospectedToken } from '@mocks/hydra-app.mock';

import { TokenIntrospection } from './token-introspection';

describe('TokenIntrospection', () => {
    let fixture: ComponentFixture<TokenIntrospection>;
    let element: HTMLElement;
    let tokens: ReturnType<typeof getAuthApi>['admin']['hydra']['tokens'];

    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
        element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        await fixture.whenStable();
    };

    beforeEach(async () => {
        const authApi = getAuthApi();
        tokens = authApi.admin.hydra.tokens;
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
        fixture = TestBed.createComponent(TokenIntrospection);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('TokenIntrospection introspect', () => {
        it('should not send an empty token', async () => {
            fill('token', '   ');

            await submit();

            expect(tokens.introspect).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            tokens.introspect.mockRejectedValue(new Error('Any'));
            fill('token', 'token');

            await submit();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should say when the token is not active', async () => {
            tokens.introspect.mockResolvedValue({ active: false });
            fill('token', ' token ');

            await submit();

            expect(tokens.introspect).toHaveBeenCalledWith({ token: 'token', scope: undefined });
            expect(element.querySelector('s84-badge')?.textContent.trim()).toBe('No activo');
            expect(element.textContent).toContain('Ha caducado, se ha revocado');
            expect(element.querySelector('dl')).toBeNull();
        });

        it('should show what Hydra knows of an active token', async () => {
            tokens.introspect.mockResolvedValue(getIntrospectedToken());
            fill('token', 'token');
            fill('scope', ' openid ');

            await submit();

            const details = element.querySelector('dl');
            expect(tokens.introspect).toHaveBeenCalledWith({ token: 'token', scope: 'openid' });
            expect(element.querySelector('s84-badge')?.textContent.trim()).toBe('Activo');
            expect(details?.querySelector('app-identity-ref')?.textContent).toBe('robot');
            expect(details?.querySelector('a')?.getAttribute('href')).toBe('/admin/hydra/clients/portal');
            expect(details?.textContent).toContain('reports:read');
            expect(details?.textContent).toContain('https://api.test');
            expect(details?.textContent).toContain('access_token Bearer');
            expect(JSON.parse(details?.querySelector('pre')?.textContent ?? '')).toStrictEqual({ team: 'energy' });
        });

        it('should leave out what the token does not have', async () => {
            tokens.introspect.mockResolvedValue(
                getIntrospectedToken({ subject: undefined, audience: [], ext: undefined }),
            );
            fill('token', 'token');

            await submit();

            const details = element.querySelector('dl');
            expect(details?.querySelector('app-identity-ref')).toBeNull();
            expect(details?.textContent).not.toContain('Audiencia');
            expect(details?.querySelector('pre')).toBeNull();
        });
    });
});
