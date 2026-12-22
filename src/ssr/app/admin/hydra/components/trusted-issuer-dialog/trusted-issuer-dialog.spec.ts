import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getTrustedJwtIssuer } from '@mocks/hydra-app.mock';
import { textOf } from '@mocks/text.mock';

import { TrustedIssuerDialog } from './trusted-issuer-dialog';

const JWK = { kty: 'RSA', kid: 'idp-key', alg: 'RS256', use: 'sig', n: 'modulus', e: 'AQAB' };

describe('TrustedIssuerDialog', () => {
    let fixture: ComponentFixture<TrustedIssuerDialog>;
    let element: HTMLElement;
    let trustedIssuers: ReturnType<typeof getAuthApi>['admin']['hydra']['trustedIssuers'];
    const dialogRef = { close: vi.fn() };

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
        dialogRef.close.mockReset();
        const authApi = getAuthApi();
        trustedIssuers = authApi.admin.hydra.trustedIssuers;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: DialogRef, useValue: dialogRef }],
        });
        fixture = TestBed.createComponent(TrustedIssuerDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('TrustedIssuerDialog instance', () => {
        it('should expire in a year by default', () => {
            const expiresAt = element.querySelector<HTMLInputElement>('[name=expiresAt]')?.value ?? '';

            expect(new Date(expiresAt).getFullYear()).toBe(new Date().getFullYear() + 1);
        });
    });

    describe('TrustedIssuerDialog save', () => {
        it('should not send a missing key', async () => {
            fill('issuer', 'https://idp.test');

            await submit();

            expect(trustedIssuers.create).not.toHaveBeenCalled();
            expect(element.querySelector('[role=alert]')?.textContent).toBe('La clave no es un objeto JSON válido.');
        });

        it('should not send a key that is not JSON', async () => {
            fill('jwk', '{ kty: RSA');

            await submit();

            expect(trustedIssuers.create).not.toHaveBeenCalled();
            expect(element.querySelector('[role=alert]')?.textContent).toBe('La clave no es un objeto JSON válido.');
        });

        it('should stay open when it fails', async () => {
            trustedIssuers.create.mockRejectedValue(new BiaApiError(409));
            fill('jwk', JSON.stringify(JWK));

            await submit();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('Ya existe otro elemento con esos datos.');
            expect(dialogRef.close).not.toHaveBeenCalled();
        });

        it('should trust the issuer for one subject and close with it', async () => {
            trustedIssuers.create.mockResolvedValue(getTrustedJwtIssuer());
            fill('issuer', ' https://idp.test ');
            fill('subject', ' robot ');
            fill('expiresAt', '2027-01-01T10:00');
            fill('jwk', JSON.stringify(JWK));
            const scope = element.querySelector<HTMLInputElement>('app-tag-input input')!;
            scope.value = 'reports:read';
            scope.dispatchEvent(new Event('blur'));

            await submit();

            expect(trustedIssuers.create).toHaveBeenCalledWith({
                issuer: 'https://idp.test',
                subject: 'robot',
                allowAnySubject: false,
                scope: ['reports:read'],
                expiresAt: new Date('2027-01-01T10:00').toISOString(),
                jwk: JWK,
            });
            expect(dialogRef.close).toHaveBeenCalledWith(getTrustedJwtIssuer());
        });

        it('should trust the issuer for any subject', async () => {
            trustedIssuers.create.mockResolvedValue(getTrustedJwtIssuer({ allowAnySubject: true }));
            fill('issuer', 'https://idp.test');
            fill('jwk', JSON.stringify(JWK));
            [...element.querySelectorAll<HTMLElement>('.s84-button-toggle__button')]
                .find((segment) => textOf(segment) === 'Cualquier sujeto')
                ?.click();
            await fixture.whenStable();

            expect(element.querySelector('[name=subject]')).toBeNull();
            expect(element.textContent).toContain('en nombre de cualquier usuario');

            await submit();

            expect(trustedIssuers.create).toHaveBeenCalledWith(
                expect.objectContaining({ subject: undefined, allowAnySubject: true }),
            );
        });
    });
});
