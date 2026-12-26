import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { CheckPage } from './check-page';

describe('CheckPage', () => {
    let fixture: ComponentFixture<CheckPage>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const ask = async (subjectId: string) => {
        fill('namespace', 'Group');
        fill('object', 'devs');
        fill('relation', 'members');
        fill('subjectId', subjectId);
        element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        await fixture.whenStable();
    };

    beforeEach(async () => {
        authApi = getAuthApi();
        authApi.admin.keto.namespaces.mockResolvedValue([]);
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
        fixture = TestBed.createComponent(CheckPage);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('CheckPage instance', () => {
        it('should ask for relations or permissions', () => {
            expect(element.textContent).toContain('Relación o permiso');
            expect(element.querySelector('[role=status]')).toBeNull();
        });
    });

    describe('CheckPage check', () => {
        it('should show the error', async () => {
            authApi.admin.keto.check.mockRejectedValue(new Error('Any'));

            await ask('ada');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
            expect(element.querySelector('[role=status]')).toBeNull();
        });

        it('should say whether it is allowed and how long it took', async () => {
            authApi.admin.keto.check.mockResolvedValue({ allowed: true, took: 3 });
            fill('maxDepth', '5');

            await ask(' ada ');

            const result = element.querySelector('[role=status]');
            expect(authApi.admin.keto.check).toHaveBeenCalledWith({
                namespace: 'Group',
                object: 'devs',
                relation: 'members',
                subjectId: 'ada',
                maxDepth: 5,
            });
            expect(result?.textContent).toContain('Permitido');
            expect(result?.textContent).toContain('Group:devs#members@ada');
            expect(result?.textContent).toContain('3 ms');
            expect(element.textContent).not.toContain('Últimas comprobaciones');
        });

        it('should keep the last checks', async () => {
            authApi.admin.keto.check.mockResolvedValueOnce({ allowed: true, took: 3 });
            authApi.admin.keto.check.mockResolvedValueOnce({ allowed: false, took: 1 });
            await ask('ada');

            await ask('bea');

            const rows = [...element.querySelectorAll('tbody tr')].map((row) => row.textContent);
            expect(authApi.admin.keto.check).toHaveBeenLastCalledWith(
                expect.objectContaining({ subjectId: 'bea', maxDepth: undefined }),
            );
            expect(element.querySelector('[role=status]')?.textContent).toContain('Denegado');
            expect(element.textContent).toContain('Últimas comprobaciones');
            expect(rows[0]).toContain('Group:devs#members@bea');
            expect(rows[1]).toContain('Permitido');
        });
    });
});
