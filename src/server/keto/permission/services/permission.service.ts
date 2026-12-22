import { performance } from 'node:perf_hooks';

import { inject, injectable } from 'inversify';

import { PermissionApi } from '@ory/keto-client-fetch';

import { PermissionCheck } from '../../../../package';

import { KetoTokens } from '../../keto.tokens';

import { toRelationship } from '../../relation-tuple/functions/to-relationship.function';
import { toExpandTree } from '../functions/to-expand-tree.function';
import { IExpandRequest, IPermissionService } from '../interfaces';

/** Questions to Keto, to see the permissions as it sees them */
@injectable()
export class PermissionService implements IPermissionService {
    constructor(@inject(KetoTokens.PermissionApi) private readonly permissionApi: PermissionApi) {}

    public async check({ maxDepth, ...tuple }: PermissionCheck) {
        const start = performance.now();
        // Not the OrError variant: a denial is an answer, not an error
        const { allowed } = await this.permissionApi.postCheckPermission({
            maxDepth,
            postCheckPermissionBody: toRelationship(tuple),
        });

        return { allowed, took: Math.round((performance.now() - start) * 10) / 10 };
    }

    public async expand({ namespace, object, relation, maxDepth }: IExpandRequest) {
        const tree = await this.permissionApi.expandPermissions({
            namespace,
            object,
            relation,
            maxDepth: maxDepth ? Number(maxDepth) : undefined,
        });

        return toExpandTree(tree);
    }
}
