import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { Pager } from './pager';

describe('Pager', () => {
    let fixture: ComponentFixture<Pager>;

    const buttons = () => [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    const setNext = async (token?: string) => {
        fixture.componentRef.setInput('nextToken', token);
        await fixture.whenStable();
    };
    const click = async (index: number) => {
        buttons()[index].click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        fixture = TestBed.createComponent(Pager);
    });

    describe('Pager instance', () => {
        it('should not be visible with only one page', async () => {
            await setNext(undefined);

            expect(buttons()).toHaveLength(0);
        });

        it('should disable previous in the first page', async () => {
            await setNext('2');

            expect(buttons().map(({ disabled }) => disabled)).toStrictEqual([true, false]);
        });
    });

    describe('Pager previous', () => {
        it('should walk back every page', async () => {
            await setNext('2');
            await click(1);
            await setNext('3');
            await click(1);
            await setNext(undefined);

            expect(fixture.componentInstance.token()).toBe('3');
            expect(buttons().map(({ disabled }) => disabled)).toStrictEqual([false, true]);

            await click(0);
            expect(fixture.componentInstance.token()).toBe('2');

            await click(0);
            expect(fixture.componentInstance.token()).toBeUndefined();
        });
    });
});
