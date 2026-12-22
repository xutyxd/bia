import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogRef } from '@angular/cdk/dialog';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity, getIdentitySchema } from '@mocks/identity.mock';

import { IdentityCreateDialog } from './identity-create-dialog';

describe('IdentityCreateDialog', () => {
    let fixture: ComponentFixture<IdentityCreateDialog>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    const dialogRef = { close: vi.fn() };

    const fill = (type: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[type=${type}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
        element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        await fixture.whenStable();
    };

    beforeEach(async () => {
        dialogRef.close.mockReset();
        authApi = getAuthApi();
        authApi.admin.kratos.schemas.list.mockResolvedValue([getIdentitySchema()]);
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: DialogRef, useValue: dialogRef }],
        });
        fixture = TestBed.createComponent(IdentityCreateDialog);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('IdentityCreateDialog save', () => {
        it('should not send an invalid form', async () => {
            await submit();

            expect(authApi.admin.kratos.identities.create).not.toHaveBeenCalled();
            expect(element.textContent).toContain('Este campo es obligatorio.');
        });

        it('should stay open when the identity already exists', async () => {
            authApi.admin.kratos.identities.create.mockRejectedValue(new BiaApiError(409));
            fill('email', 'ada@example.com');
            fill('text', 'ada');
            await submit();

            await vi.waitFor(() => expect(element.querySelector('[role=alert]')).not.toBeNull());

            expect(element.querySelector('[role=alert]')?.textContent).toBe('Ya existe otro elemento con esos datos.');
            expect(dialogRef.close).not.toHaveBeenCalled();
        });

        it('should create the identity and close with it', async () => {
            authApi.admin.kratos.identities.create.mockResolvedValue(getIdentity());
            fill('email', 'ada@example.com');
            fill('text', 'ada');
            await submit();

            await vi.waitFor(() => expect(dialogRef.close).toHaveBeenCalledWith(getIdentity()));

            expect(authApi.admin.kratos.identities.create).toHaveBeenCalledWith({
                schemaId: 'default',
                traits: { email: 'ada@example.com', username: 'ada', newsletter: false },
            });
        });
    });
});
