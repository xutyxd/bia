import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LlDialog } from '@litline/design/dialog';

import { JsonWebKeySet } from '@package';

import { JsonDialog } from '@common/components/json-dialog/json-dialog';
import { ConfirmService } from '@common/services/confirm.service';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getJsonWebKey, getJsonWebKeySet } from '@mocks/hydra-app.mock';
import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../../services/me.service';

import { KeyList } from './key-list';

describe('KeyList', () => {
    let fixture: ComponentFixture<KeyList>;
    let element: HTMLElement;
    let keys: ReturnType<typeof getAuthApi>['admin']['hydra']['keys'];
    const confirmService = { ask: vi.fn() };

    const render = async (sets: JsonWebKeySet[] = [getJsonWebKeySet()]) => {
        keys.list.mockResolvedValue(sets);
        fixture = TestBed.createComponent(KeyList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const click = async (text: string, within: ParentNode = element) => {
        [...within.querySelectorAll('button')].find((button) => textOf(button) === text)?.click();
        // Let the confirmation and the request end
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    const keySet = (index: number) => element.querySelectorAll('section')[index];

    beforeEach(() => {
        confirmService.ask.mockReset();
        const authApi = getAuthApi();
        keys = authApi.admin.hydra.keys;
        TestBed.configureTestingModule({
            providers: [...provideAppTesting(authApi), { provide: ConfirmService, useValue: confirmService }],
        });
    });

    describe('KeyList instance', () => {
        it('should offer to retry when it fails', async () => {
            keys.list.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');

            await click('Reintentar');

            expect(element.querySelectorAll('tbody tr')).toHaveLength(1);
        });

        it('should show the sets, the key it signs with first', async () => {
            await render([
                getJsonWebKeySet({ keys: [getJsonWebKey({ kid: 'new' }), getJsonWebKey({ kid: 'old' })] }),
                getJsonWebKeySet({ set: 'hydra.jwt.access-token', keys: [] }),
            ]);

            const rows = [...element.querySelectorAll('tbody tr')];
            expect(keySet(0).querySelector('h2')?.textContent).toBe('hydra.openid.id-token');
            expect(rows[0].textContent).toContain('new');
            expect(rows[0].textContent).toContain('Firma');
            expect(rows[0].textContent).toContain('ES256');
            expect(rows[1].textContent).not.toContain('Firma');
            expect(keySet(1).textContent).toContain('Sin claves: Hydra las crea cuando las necesita.');
        });
    });

    describe('KeyList rotate', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Rotar');

            expect(keys.create).not.toHaveBeenCalled();
        });

        it('should show the error', async () => {
            confirmService.ask.mockResolvedValue(true);
            keys.create.mockRejectedValue(new Error('Any'));
            await render();

            await click('Rotar');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se ha podido completar la acción.');
        });

        it('should add a key with the algorithm the set already uses', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();

            await click('Rotar');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({
                    message:
                        'Se añadirá una clave ES256 a hydra.openid.id-token y Hydra firmará con ella a partir de ahora.',
                }),
            );
            expect(keys.create).toHaveBeenCalledWith('hydra.openid.id-token', { alg: 'ES256', use: 'sig' });
            expect(keys.list).toHaveBeenCalledTimes(2);
            expect(element.querySelector('[role=status]')?.textContent).toBe('Clave creada: Hydra ya firma con ella.');
        });

        it('should add an RS256 key to an empty set, or the algorithm chosen', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render([getJsonWebKeySet({ keys: [] }), getJsonWebKeySet({ set: 'other' })]);

            await click('Rotar', keySet(0));
            keySet(1).querySelector<HTMLElement>('ll-select')?.click();
            await fixture.whenStable();
            [...document.querySelectorAll<HTMLElement>('.ll-select__panel ll-option')]
                .find((option) => textOf(option) === 'EdDSA')
                ?.click();
            await fixture.whenStable();
            await click('Rotar', keySet(1));

            expect(keys.create).toHaveBeenNthCalledWith(1, 'hydra.openid.id-token', { alg: 'RS256', use: 'sig' });
            expect(keys.create).toHaveBeenNthCalledWith(2, 'other', { alg: 'EdDSA', use: 'sig' });
        });
    });

    describe('KeyList delete', () => {
        it('should do nothing without confirmation', async () => {
            confirmService.ask.mockResolvedValue(false);
            await render();

            await click('Borrar');

            expect(keys.delete).not.toHaveBeenCalled();
        });

        it('should warn when it is the last key of the set', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render();

            await click('Borrar');

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: expect.stringContaining('key-id es la única clave del set') }),
            );
            expect(keys.delete).toHaveBeenCalledWith('hydra.openid.id-token', 'key-id');
            expect(element.querySelector('[role=status]')?.textContent).toBe('Clave borrada.');
        });

        it('should delete an old key', async () => {
            confirmService.ask.mockResolvedValue(true);
            await render([getJsonWebKeySet({ keys: [getJsonWebKey({ kid: 'new' }), getJsonWebKey({ kid: 'old' })] })]);

            await click('Borrar', element.querySelectorAll('tbody tr')[1]);

            expect(confirmService.ask).toHaveBeenCalledWith(
                expect.objectContaining({ message: 'Los tokens firmados con old dejarán de verificarse.' }),
            );
            expect(keys.delete).toHaveBeenCalledWith('hydra.openid.id-token', 'old');
        });
    });

    describe('KeyList show', () => {
        it('should show the public key as JSON', async () => {
            const open = vi.spyOn(TestBed.inject(LlDialog), 'open').mockReturnValue({} as never);
            await render();

            await click('Pública');

            expect(open).toHaveBeenCalledWith(JsonDialog, {
                data: { title: 'key-id', value: getJsonWebKey() },
                width: '720px',
            });
        });
    });

    describe('KeyList permissions', () => {
        beforeEach(() => {
            TestBed.overrideProvider(MeService, { useValue: getMeService(getMe({ permissions: ['keys:view'] })) });
        });

        it('should only show the keys without permission to manage them', async () => {
            await render();

            const labels = [...element.querySelectorAll('button')].map((button) => textOf(button));
            expect(labels).toHaveLength(1);
            expect(element.querySelector('ll-select')).toBeNull();
        });
    });
});
