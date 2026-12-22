import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { FlowError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { FlowErrorPage } from './flow-error-page';

describe('FlowErrorPage', () => {
    const render = async (flowError: FlowError | null) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { data: { flowError } } } },
            ],
        });
        const fixture = TestBed.createComponent(FlowErrorPage);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    describe('FlowErrorPage instance', () => {
        it('should show a generic message without detail', async () => {
            const element = await render(null);

            expect(element.querySelector('h1')?.textContent).toBe('Algo ha ido mal');
            expect(element.querySelector('s84-alert')).toBeNull();
            expect(element.querySelector('s84-card-header')?.textContent).toContain('ERR-500 // FAULT');
        });

        it('should show the reason when there is one', async () => {
            const element = await render({ id: 'error', message: 'Forbidden', reason: 'CSRF token is missing' });

            expect(element.querySelector('s84-alert')?.textContent).toContain('CSRF token is missing');
        });
    });
});
