import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getGraphTuples } from '@mocks/relation-graph.mock';
import { textOf } from '@mocks/text.mock';

import { GraphInputs } from './graph-inputs';

describe('GraphInputs', () => {
    it('should offer each relation, warning about loops', async () => {
        const [tuple, other] = getGraphTuples(['Role:a#members_user@ada', 'Role:a#members_group@Group:acme']);
        const connections = [
            { relation: 'members_user', tuple, loop: false },
            { relation: 'members_group', tuple: other, loop: true },
        ];
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        const fixture = TestBed.createComponent(GraphInputs);
        const connected = vi.fn();
        fixture.componentRef.setInput('connections', connections);
        fixture.componentInstance.connected.subscribe(connected);
        await fixture.whenStable();
        const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];

        buttons[1].click();

        expect(buttons.map(textOf)).toStrictEqual(['members_user', 'members_group']);
        expect(buttons.map((button) => !!button.querySelector('s84-icon'))).toStrictEqual([false, true]);
        expect(connected).toHaveBeenCalledWith(connections[1]);
    });
});
