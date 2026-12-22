import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { ConfirmService } from './confirm.service';

const DATA = { title: 'Eliminar', message: '¿Seguro?', confirm: 'Sí, eliminar' };

describe('ConfirmService', () => {
    const open = async () => {
        const promise = TestBed.inject(ConfirmService).ask(DATA);
        await vi.waitFor(() =>
            expect(document.querySelector('s84-confirm-dialog')?.textContent).toContain(DATA.confirm),
        );

        const buttons = [
            ...document.querySelectorAll<HTMLButtonElement>('s84-confirm-dialog [s84DialogActions] button'),
        ];

        return { promise, buttons };
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
    });

    describe('ConfirmService ask', () => {
        it('should be false when the user cancels', async () => {
            const { promise, buttons } = await open();

            buttons[0].click();

            await expect(promise).resolves.toBe(false);
        });

        it('should be true when the user confirms', async () => {
            const { promise, buttons } = await open();

            expect(buttons[1].textContent.trim()).toBe('Sí, eliminar');
            buttons[1].click();

            await expect(promise).resolves.toBe(true);
        });
    });
});
