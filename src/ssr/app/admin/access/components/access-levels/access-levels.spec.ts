import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAccess } from '@mocks/access.mock';
import { textOf } from '@mocks/text.mock';

import { AccessLevels } from './access-levels';

describe('AccessLevels', () => {
    let fixture: ComponentFixture<AccessLevels>;
    let element: HTMLElement;

    const render = async (inputs: Record<string, unknown>) => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        fixture = TestBed.createComponent(AccessLevels);
        element = fixture.nativeElement;
        Object.entries({ areas: getAccess().areas, levels: {}, ...inputs }).forEach(([name, value]) =>
            fixture.componentRef.setInput(name, value),
        );
        await fixture.whenStable();
    };
    const options = (index: number) =>
        [...element.querySelectorAll('s84-button-toggle-group')[index].querySelectorAll('button')].map((button) =>
            textOf(button),
        );

    describe('AccessLevels instance', () => {
        it('should only offer the levels each area has', async () => {
            await render({ admin: true });

            expect(options(0)).toStrictEqual(['Sin acceso', 'Ver', 'Responsable']);
            expect(options(1)).toStrictEqual(['Sin acceso', 'Ver', 'Gestionar', 'Responsable']);
        });

        it('should leave who is responsible to administrators', async () => {
            await render({ levels: { messages: 'grant' } });

            expect(options(1)).toStrictEqual(['Sin acceso', 'Ver', 'Gestionar']);
            // It is shown, but it can not be taken away
            expect(options(0)).toStrictEqual(['Sin acceso', 'Ver', 'Responsable']);
            const buttons = element.querySelector('s84-button-toggle-group')!.querySelectorAll('button');
            expect([...buttons].every(({ disabled }) => disabled)).toBe(true);
        });

        it('should say what a level does and what a profile already gives', async () => {
            await render({
                levels: { clients: 'manage' },
                profileLevels: { messages: { profile: 'support', level: 'view' } },
            });

            expect(element.textContent).toContain('Crear, editar y borrar aplicaciones');
            expect(element.querySelector('.access-levels__profile')?.textContent).toBe(
                'El perfil support ya le da: Ver.',
            );
        });
    });

    describe('AccessLevels choose', () => {
        it('should change only that area', async () => {
            await render({ levels: { messages: 'view' } });

            element.querySelectorAll('s84-button-toggle-group')[1].querySelectorAll('button')[2].click();
            await fixture.whenStable();

            expect(fixture.componentInstance.levels()).toStrictEqual({ messages: 'view', clients: 'manage' });
        });
    });
});
