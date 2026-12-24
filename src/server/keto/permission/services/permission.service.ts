import { performance } from 'node:perf_hooks';

import { inject, injectable } from 'inversify';

import { PermissionApi } from '@ory/keto-client-fetch';

import { PermissionCheck, PermissionCheckBatch } from '../../../../package';

import { KetoTokens } from '../../keto.tokens';

import { toRelationship } from '../../relation-tuple/functions/to-relationship.function';
import { toExpandTree } from '../functions/to-expand-tree.function';
import { IExpandRequest, IPermissionService } from '../interfaces';

/** Most checks Keto answers in one call, unless its `limit.max_batch_check_size` says otherwise */
const BATCH_SIZE = 10;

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

    public async checkBatch(checks: PermissionCheckBatch) {
        const batches = Array.from({ length: Math.ceil(checks.length / BATCH_SIZE) }, (_, index) =>
            checks.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
        );
        const answers = await Promise.all(
            batches.map((batch) =>
                this.permissionApi.batchCheckPermission({
                    batchCheckPermissionBody: { tuples: batch.map(toRelationship) },
                }),
            ),
        );

        return answers.flatMap(({ results }) =>
            results.map(({ allowed, error }) => (error ? { allowed, error } : { allowed })),
        );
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
