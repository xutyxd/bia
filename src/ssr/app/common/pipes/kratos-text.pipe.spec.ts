import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { KratosTextPipe } from './kratos-text.pipe';

describe('KratosTextPipe', () => {
    let pipe: KratosTextPipe;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        pipe = TestBed.runInInjectionContext(() => new KratosTextPipe());
    });

    describe('KratosTextPipe transform', () => {
        it('should use the name without message', () => {
            expect(pipe.transform(undefined, 'field')).toBe('field');
        });

        it('should use the text of Kratos when there is no translation', () => {
            expect(pipe.transform({ id: 1, type: 'info', text: 'New message' })).toBe('New message');
        });

        it('should translate by id', () => {
            expect(pipe.transform({ id: 4000002, type: 'error', text: 'Missing' })).toBe('Este campo es obligatorio.');
        });

        it('should translate the label of a trait by its name', () => {
            expect(pipe.transform({ id: 1070002, type: 'info', text: 'First name' }, 'traits.name.first')).toBe(
                'Nombre',
            );
        });

        it('should use the context of the message', () => {
            const message = { id: 4000032, type: 'error', text: 'Too short', context: { min_length: 8 } } as const;

            expect(pipe.transform(message)).toContain('8');
        });
    });
});
