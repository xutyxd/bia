import { INamespacesController } from '../namespace';
import { ICheckController, IExpandController } from '../permission';
import { IRelationTuplesController } from '../relation-tuple';

import { KetoController } from './keto.controller';

describe('KetoController', () => {
    describe('KetoController instance', () => {
        it('should nest the controllers of tuples, check, expand and namespaces', () => {
            const relationTuplesController = { path: '/relation-tuples' } as IRelationTuplesController;
            const checkController = { path: '/check' } as ICheckController;
            const expandController = { path: '/expand' } as IExpandController;
            const namespacesController = { path: '/namespaces' } as INamespacesController;

            const controller = new KetoController(
                relationTuplesController,
                checkController,
                expandController,
                namespacesController,
            );

            expect(controller.path).toBe('/keto');
            expect(controller.routes).toStrictEqual([]);
            expect(controller.subControllers).toStrictEqual([
                relationTuplesController,
                checkController,
                expandController,
                namespacesController,
            ]);
        });
    });
});
