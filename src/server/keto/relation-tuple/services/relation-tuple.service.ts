import { inject, injectable } from 'inversify';

import { RelationshipApi } from '@ory/keto-client-fetch';

import { RelationTuple, RelationTuplePatch, RelationTuplesQuery } from '../../../../package';

import { KetoTokens } from '../../keto.tokens';

import { toRelationTuple } from '../functions/to-relation-tuple.function';
import { toRelationship } from '../functions/to-relationship.function';
import { IRelationTupleService } from '../interfaces';

const PAGE_SIZE = 50;

@injectable()
export class RelationTupleService implements IRelationTupleService {
    constructor(
        @inject(KetoTokens.RelationshipReadApi) private readonly readApi: RelationshipApi,
        @inject(KetoTokens.RelationshipWriteApi) private readonly writeApi: RelationshipApi,
    ) {}

    public async list({ pageToken, ...filters }: RelationTuplesQuery) {
        // Keto filters by what it gets: an empty filter would only match empty values. For a subject set that is what
        // is wanted: without relation it is the object itself, and Keto rejects it if the relation is missing
        const present = Object.fromEntries(
            Object.entries(filters).filter(
                ([name, value]) => value || (name === 'subjectSetRelation' && value === '' && filters.subjectSetObject),
            ),
        );
        const { relation_tuples = [], next_page_token } = await this.readApi.getRelationships({
            ...present,
            pageSize: PAGE_SIZE,
            pageToken,
        });

        return { data: relation_tuples.map(toRelationTuple), nextPageToken: next_page_token || undefined };
    }

    public async create(tuple: RelationTuple) {
        const created = await this.writeApi.createRelationship({ createRelationshipBody: toRelationship(tuple) });

        return toRelationTuple(created);
    }

    public async patch(changes: RelationTuplePatch) {
        await this.writeApi.patchRelationships({
            relationshipPatch: changes.map(({ action, tuple }) => ({ action, relation_tuple: toRelationship(tuple) })),
        });
    }
}
