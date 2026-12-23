import { TestBed } from '@angular/core/testing';

import { BiaApiError } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { ErrorTextService } from './error-text.service';

describe('ErrorTextService', () => {
    let service: ErrorTextService;

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        service = TestBed.inject(ErrorTextService);
    });

    describe('ErrorTextService get', () => {
        it.each([
            [new Error('Other')],
            [new BiaApiError(400)],
            [new BiaApiError(500, 'Internal detail')],
        ])('should use a generic text for %s', (error) => {
            expect(service.get(error)).toBe('No se ha podido completar la acción.');
        });

        it('should explain a missing permission', () => {
            expect(service.get(new BiaApiError(403))).toContain('No tienes permiso para hacerlo');
        });

        it('should explain a conflict', () => {
            const error = new BiaApiError(409, 'Already exists');

            expect(service.get(error)).toBe('Ya existe otro elemento con esos datos.');
        });

        it('should show the reason of Kratos when the data is not valid', () => {
            const error = new BiaApiError(400, 'email is not valid');

            expect(service.get(error)).toBe('email is not valid');
        });
    });
});
