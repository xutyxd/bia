import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getExpandTree } from '@mocks/keto-app.mock';

import { ExpandNode } from './expand-node';

describe('ExpandNode', () => {
    describe('ExpandNode instance', () => {
        it('should show the node, its subject and its children', async () => {
            TestBed.configureTestingModule({ providers: provideAppTesting() });

            const fixture = TestBed.createComponent(ExpandNode);
            fixture.componentRef.setInput('node', getExpandTree());
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            const badges = [...element.querySelectorAll('ll-badge')];
            expect(badges.map((badge) => badge.textContent.trim())).toStrictEqual([
                'Unión',
                'Sujeto',
                'Sin tipo',
                'Sujeto',
            ]);
            expect(badges[0].className).toContain('ll-color-neutral');
            expect(badges[1].className).toContain('ll-color-success');
            expect(badges[2].className).toContain('ll-color-neutral');
            expect([...element.querySelectorAll('app-tuple-subject')].map((item) => item.textContent)).toStrictEqual([
                'Group:devs#members',
                'ada',
                'Group:ops',
                'bea',
            ]);
        });

        it('should show a node without subject nor children', async () => {
            TestBed.configureTestingModule({ providers: provideAppTesting() });

            const fixture = TestBed.createComponent(ExpandNode);
            fixture.componentRef.setInput('node', { type: 'exclusion' });
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.querySelector('ll-badge')?.className).toContain('ll-color-error');
            expect(element.querySelector('app-tuple-subject')).toBeNull();
            expect(element.querySelector('ul')).toBeNull();
        });
    });
});
