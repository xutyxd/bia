import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConsentSession } from '@package';

import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getConsentSession, HYDRA_SUBJECT } from '@mocks/hydra-app.mock';
import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../../services/me.service';

import { SubjectConsents } from './subject-consents';

describe('SubjectConsents', () => {
    let fixture: ComponentFixture<SubjectConsents>;
    let element: HTMLElement;
    let subjects: ReturnType<typeof getAuthApi>['admin']['hydra']['subjects'];
    const confirmService = { ask: vi.fn() };

    const render = async (data: ConsentSession[] = [getConsentSession()]) => {
        subjects.consents.mockResolvedValue({ data });
        fixture = TestBed.createComponent(SubjectConsents);
        fixture.componentRef.setInput('subject', HYDRA_SUBJECT);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const click = async (text: string) => {
        [...element.querySelectorAll('button')].find((button) => textOf(button) === text)?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };

    beforeEach(() => {
        confirmService.ask.mockReset();
        const authApi = getAuthApi();
        subjects = authApi.admin.hydra.subjects;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('SubjectConsents instance', () => {
        it('should say when they can not be loaded', async () => {
            subjects.consents.mockRejectedValueOnce(new Error('Any'));

            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should say when no application has access', async () => {
            await render([]);

            expect(element.textContent).toContain('No ha dado acceso a ninguna aplicación.');
            expect(element.textContent).not.toContain('Revocar todas');
        });

        it('should show the applications and what they were granted', async () => {
            await render([
                getConsentSession(),
                getConsentSession({ clientId: 'robot', clientName: undefined, logoUri: undefined, rememberFor: 7200 }),
                getConsentSession({ clientId: 'once', remember: false }),
            ]);

            const rows = [...element.querySelectorAll('tbody tr')];
            expect(subjects.consents).toHaveBeenCalledWith(HYDRA_SUBJECT, { pageToken: undefined });
            expect(rows[0].querySelector('img')?.getAttribute('src')).toBe('https://portal.test/logo.png');
            expect(rows[0].querySelector('a')?.textContent).toBe('Portal');
            expect(rows[0].querySelector('a')?.getAttribute('href')).toBe('/admin/hydra/clients/portal');
            expect([...rows[0].querySelectorAll('s84-badge')].map((badge) => badge.textContent.trim())).toStrictEqual([
                'openid',
                'offline',
                'https://api.test',
            ]);
            expect(rows[0].textContent).toContain('Siempre');
            expect(rows[1].querySelector('img')).toBeNull();
            expect(rows[1].querySelector('a')?.textContent).toBe('robot');
            expect(rows[1].textContent).toContain('2 h');
            expect(rows[2].children[3].textContent.trim()).toBe('No');
        });
    });

    describe('SubjectConsents revoke', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Revocar');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: expect.stringContaining('Portal dejará de tener acceso') }),
            );
            expect(subjects.revokeConsents).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            subjects.revokeConsents.mockRejectedValue(new Error('Any'));
            await render();

            await click('Revocar');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
            expect(element.querySelector('[role=status]')).toBeNull();
        });

        it('should revoke the access of the application and load the list again', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            subjects.consents.mockResolvedValue({ data: [] });

            await click('Revocar');

            expect(subjects.revokeConsents).toHaveBeenCalledWith(HYDRA_SUBJECT, 'portal');
            expect(element.querySelector('[role=status]')?.textContent).toBe('Acceso revocado.');
            expect(element.textContent).toContain('No ha dado acceso a ninguna aplicación.');
        });
    });

    describe('SubjectConsents revokeAll', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Revocar todas');

            expect(subjects.revokeConsents).not.toHaveBeenCalled();
        });

        it('should revoke the access of every application', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();
            subjects.consents.mockResolvedValue({ data: [] });

            await click('Revocar todas');

            expect(subjects.revokeConsents).toHaveBeenCalledWith(HYDRA_SUBJECT);
            expect(subjects.consents).toHaveBeenLastCalledWith(HYDRA_SUBJECT, { pageToken: undefined });
            expect(element.querySelector('[role=status]')?.textContent).toBe('Acceso revocado.');
        });
    });

    describe('SubjectConsents revokeLogin', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Cerrar su sesión OAuth2');

            expect(subjects.revokeLoginSessions).not.toHaveBeenCalled();
        });

        it('should close the OAuth2 session of the user', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();

            await click('Cerrar su sesión OAuth2');

            expect(subjects.revokeLoginSessions).toHaveBeenCalledWith(HYDRA_SUBJECT);
            expect(element.querySelector('[role=status]')?.textContent).toBe('Sesión de OAuth2 cerrada.');
        });
    });

    describe('SubjectConsents permissions', () => {
        beforeEach(() => {
            TestBed.overrideProvider(MeService, { useValue: getMeService(getMe({ permissions: ['consents:view'] })) });
        });

        it('should only show the consents without permission to manage them', async () => {
            await render();

            expect(element.querySelector('tbody')?.textContent).toContain('Portal');
            expect(element.querySelector('button')).toBeNull();
            expect(element.querySelector('tbody a')).toBeNull();
        });
    });
});
