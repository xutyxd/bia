import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KetoNamespace } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getKetoNamespaces } from '@mocks/keto-app.mock';
import { textOf } from '@mocks/text.mock';

import { newTupleDraft } from '../../functions/tuple-draft.function';
import { ITupleDraft } from '../../interfaces/tuple-draft.interface';

import { TupleFields } from './tuple-fields';

describe('TupleFields', () => {
    let fixture: ComponentFixture<TupleFields>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const render = async (
        draft: ITupleDraft,
        { namespaces = getKetoNamespaces(), permissions = false, fixedSubject = false } = {},
    ) => {
        authApi.admin.keto.namespaces.mockResolvedValue(namespaces);
        fixture = TestBed.createComponent(TupleFields);
        fixture.componentRef.setInput('draft', draft);
        fixture.componentRef.setInput('permissions', permissions);
        fixture.componentRef.setInput('fixedSubject', fixedSubject);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    /** Options of a select, opening it */
    const options = async (name: string) => {
        element.querySelector<HTMLElement>(`s84-select[name=${name}]`)?.click();
        await fixture.whenStable();

        return [...document.querySelectorAll('.s84-select__panel s84-option')].map((option) =>
            option.textContent.trim(),
        );
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('TupleFields instance', () => {
        it('should ask for free text when the model is not known', async () => {
            const draft = newTupleDraft();
            await render(draft, { namespaces: [] as KetoNamespace[] });

            fill('namespace', 'Group');
            fill('object', 'devs');
            fill('relation', 'members');
            fill('subjectId', 'ada');

            expect(element.querySelector('s84-select')).toBeNull();
            expect(draft).toStrictEqual(
                newTupleDraft({ namespace: 'Group', object: 'devs', relation: 'members', subjectId: 'ada' }),
            );
        });

        it('should not ask for the subject when it is given', async () => {
            await render(newTupleDraft({ subjectId: 'ada' }), { fixedSubject: true });

            expect(element.querySelector('fieldset')).toBeNull();
        });

        it('should offer the namespaces of the model', async () => {
            await render(newTupleDraft());

            expect(await options('namespace')).toStrictEqual(['User', 'Group', 'Role']);
            expect(element.querySelector('input[name=relation]')).not.toBeNull();
        });
    });

    describe('TupleFields relations', () => {
        it('should offer every relation of the namespace', async () => {
            await render(newTupleDraft({ namespace: 'Group' }));

            expect(await options('relation')).toStrictEqual(['members', 'owners']);
        });

        it('should offer the permissions too when they can be checked', async () => {
            await render(newTupleDraft({ namespace: 'Group' }), { permissions: true });

            expect(element.textContent).toContain('Relación o permiso');
            expect(await options('relation')).toStrictEqual(['members', 'owners', 'manage']);
        });

        it('should offer every relation to an identity when the model says nothing of users', async () => {
            await render(newTupleDraft({ namespace: 'Role', subjectId: 'ada' }), { fixedSubject: true });

            expect(await options('relation')).toStrictEqual(['grants']);
        });

        it('should offer to an identity only what accepts users', async () => {
            await render(newTupleDraft({ namespace: 'Group', subjectId: 'ada' }), { fixedSubject: true });

            expect(await options('relation')).toStrictEqual(['members']);
        });
    });

    describe('TupleFields subjectNamespaces', () => {
        it('should ask for free text when the model is not known', async () => {
            await render(newTupleDraft({ subjectMode: 'set' }), { namespaces: [] as KetoNamespace[] });

            expect(element.querySelector('input[name=subjectSetNamespace]')).not.toBeNull();
            expect(element.querySelector('input[name=subjectId]')).toBeNull();
        });

        it('should offer every namespace when the relation says nothing', async () => {
            await render(newTupleDraft({ namespace: 'Role', relation: 'grants', subjectMode: 'set' }));

            expect(await options('subjectSetNamespace')).toStrictEqual(['User', 'Group', 'Role']);
        });

        it('should offer the namespaces the relation accepts', async () => {
            await render(newTupleDraft({ namespace: 'Group', relation: 'owners', subjectMode: 'set' }));

            expect(await options('subjectSetNamespace')).toStrictEqual(['Group']);
        });

        it('should change to a subject set', async () => {
            const draft = newTupleDraft();
            await render(draft);

            [...element.querySelectorAll<HTMLElement>('.s84-button-toggle__button')]
                .find((segment) => textOf(segment) === 'Conjunto (subject set)')
                ?.click();
            await fixture.whenStable();

            expect(draft.subjectMode).toBe('set');
            expect(element.querySelector('input[name=subjectSetObject]')).not.toBeNull();
            expect(element.textContent).toContain('Vacía: los miembros del objeto.');
        });
    });
});
