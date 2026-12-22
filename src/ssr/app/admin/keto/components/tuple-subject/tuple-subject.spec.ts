import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RelationTuple } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { TupleSubject } from './tuple-subject';

describe('TupleSubject', () => {
    let fixture: ComponentFixture<TupleSubject>;
    let element: HTMLElement;

    const render = async (subject: Pick<RelationTuple, 'subjectId' | 'subjectSet'>) => {
        fixture = TestBed.createComponent(TupleSubject);
        fixture.componentRef.setInput('subject', subject);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
    });

    describe('TupleSubject instance', () => {
        it('should show the id of the subject', async () => {
            await render({ subjectId: 'robot' });

            expect(element.querySelector('a')).toBeNull();
            expect(element.querySelector('app-identity-ref')?.textContent).toBe('robot');
        });

        it('should link a subject set to its expansion', async () => {
            await render({ subjectSet: { namespace: 'Group', object: 'devs', relation: 'members' } });

            const link = element.querySelector('a');
            expect(link?.textContent).toBe('Group:devs#members');
            expect(link?.getAttribute('href')).toBe('/admin/keto/expand?namespace=Group&object=devs&relation=members');
        });

        it('should link the members of an object without relation', async () => {
            await render({ subjectSet: { namespace: 'Group', object: 'devs', relation: '' } });

            const link = element.querySelector('a');
            expect(link?.textContent).toBe('Group:devs');
            expect(link?.getAttribute('href')).toBe('/admin/keto/expand?namespace=Group&object=devs');
        });
    });
});
