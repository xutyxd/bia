import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { buildGraph } from './build-graph.function';
import { rankGraph } from './rank-graph.function';

describe('rankGraph', () => {
    const rank = (texts?: string[]) => rankGraph(buildGraph(getGraphTuples(texts), getGraphNamespaces()));

    it('should have nothing to place without nodes', () => {
        expect(rank([]).size).toBe(0);
    });

    it('should place who, through what and on what in columns that do not mix', () => {
        const ranks = rank();

        expect(Object.fromEntries(ranks)).toStrictEqual({
            '@ada': 0,
            '@bea': 0,
            'Group:acme': 1,
            'Role:member': 2,
            // Given to a group in the first column, but it goes with the rest of the objects
            'Resource:docs': 3,
            'Application:portal': 3,
            'Resource:docs/2026': 4,
        });
    });

    it('should place a loop as if it was not closed', () => {
        const ranks = rank(['Group:a#members_group@Group:b', 'Group:b#members_group@Group:a', 'Group:b#members_user@ada']);

        expect(ranks.get('Group:a')).toBe(2);
        expect(ranks.get('Group:b')).toBe(1);
    });
});
