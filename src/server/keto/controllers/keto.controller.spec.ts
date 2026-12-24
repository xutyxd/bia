import { IGraphController } from '../graph';
import { INamespacesController } from '../namespace';
import { ICheckController, IExpandController } from '../permission';
import { IRelationTuplesController } from '../relation-tuple';

import { KetoController } from './keto.controller';

describe('KetoController', () => {
    describe('KetoController instance', () => {
        it('should nest the controllers of tuples, check, expand, graph and namespaces', () => {
            const relationTuplesController = { path: '/relation-tuples' } as IRelationTuplesController;
            const checkController = { path: '/check' } as ICheckController;
            const expandController = { path: '/expand' } as IExpandController;
            const graphController = { path: '/graph' } as IGraphController;
            const namespacesController = { path: '/namespaces' } as INamespacesController;

            const controller = new KetoController(
                relationTuplesController,
                checkController,
                expandController,
                graphController,
                namespacesController,
            );

            expect(controller.path).toBe('/keto');
            expect(controller.routes).toStrictEqual([]);
            expect(controller.subControllers).toStrictEqual([
                relationTuplesController,
                checkController,
                expandController,
                graphController,
                namespacesController,
            ]);
        });
    });
});
