import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { HYDRA_SUBJECT } from '@mocks/hydra-app.mock';
import { getIdentity, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../../services/me.service';

import { ConsentPage } from './consent-page';

describe('ConsentPage', () => {
    let fixture: ComponentFixture<ConsentPage>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    let meService: ReturnType<typeof getMeService>;
    let navigate: ReturnType<typeof vi.fn>;

    const render = async (subject?: string) => {
        fixture = TestBed.createComponent(ConsentPage);
        fixture.componentRef.setInput('subject', subject);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };

    beforeEach(() => {
        authApi = getAuthApi();
        meService = getMeService();
        authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity({ id: HYDRA_SUBJECT })] });
        authApi.admin.hydra.subjects.consents.mockResolvedValue({ data: [] });
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: MeService, useFactory: () => meService }],
        });
        navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true) as never;
    });

    describe('ConsentPage instance', () => {
        it('should ask for the user first', async () => {
            await render();

            expect(element.textContent).toContain('Busca al usuario');
            expect(element.querySelector('app-identity-picker')).not.toBeNull();
            expect(authApi.admin.hydra.subjects.consents).not.toHaveBeenCalled();
        });

        it('should show the consents of the user', async () => {
            await render(HYDRA_SUBJECT);

            await vi.waitFor(() => expect(element.querySelector('app-identity-ref a')).not.toBeNull());
            expect(element.querySelector('app-identity-ref')?.textContent).toBe('ada@example.com');
            expect(authApi.admin.hydra.subjects.consents).toHaveBeenCalledWith(HYDRA_SUBJECT, {
                pageToken: undefined,
            });
        });
    });

    describe('ConsentPage pick', () => {
        it('should keep the user picked in the url', async () => {
            await render();
            const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
            input.value = 'ada';
            input.dispatchEvent(new Event('input'));
            await vi.waitFor(() => expect(element.querySelector('app-identity-picker li button')).not.toBeNull());

            element.querySelector<HTMLButtonElement>('app-identity-picker li button')?.click();

            expect(navigate).toHaveBeenCalledWith([], { queryParams: { subject: HYDRA_SUBJECT } });
        });

        it('should let another user be chosen', async () => {
            await render(HYDRA_SUBJECT);

            [...element.querySelectorAll('button')].find((button) => textOf(button) === 'Cambiar')?.click();

            expect(navigate).toHaveBeenCalledWith([], { queryParams: { subject: undefined } });
        });
    });

    describe('ConsentPage permissions', () => {
        beforeEach(() => {
            meService.me.set(getMe({ permissions: ['consents:view'] }));
        });

        it('should ask for the id without permission to search identities', async () => {
            await render();
            expect(element.querySelector('app-identity-picker')).toBeNull();

            element.querySelector<HTMLInputElement>('input[name=subject]')!.value = ` ${HYDRA_SUBJECT} `;
            element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();

            expect(navigate).toHaveBeenCalledWith([], { queryParams: { subject: HYDRA_SUBJECT } });
            expect(authApi.admin.kratos.identities.list).not.toHaveBeenCalled();
        });
    });
});
