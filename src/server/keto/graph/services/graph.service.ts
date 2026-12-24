import { inject, injectable } from 'inversify';

import { GetRelationshipsRequest, RelationshipApi } from '@ory/keto-client-fetch';

import { RelationGraph, RelationGraphQuery, RelationTuple } from '../../../../package';

import { KetoTokens } from '../../keto.tokens';

import { INamespaceService, NamespaceTokens } from '../../namespace';
import { toRelationTuple } from '../../relation-tuple/functions/to-relation-tuple.function';
import { nodeKey, objectOf, subjectOf, tupleKey, walkGraph } from '../functions/walk-graph.function';
import { IGraphService, ITupleSource } from '../interfaces';

const PAGE_SIZE = 500;
/** More would not fit in a screen, nor be understood */
const LIMITS = { tuples: 1000, nodes: 300 };

@injectable()
export class GraphService implements IGraphService {
    constructor(
        @inject(KetoTokens.RelationshipReadApi) private readonly readApi: RelationshipApi,
        @inject(NamespaceTokens.INamespaceService) private readonly namespaceService: INamespaceService,
    ) {}

    public async get({ namespace, object, subjectId }: RelationGraphQuery) {
        const everything = await this.read({});
        const start = subjectId ? { subjectId } : namespace && object ? { namespace, object } : undefined;

        if (!start) {
            return everything;
        }

        // Keto is only asked node by node when it has more than what was read
        const source = everything.truncated
            ? await this.ketoSource(everything.tuples)
            : this.memorySource(everything.tuples);

        return walkGraph(source, start, LIMITS);
    }

    /** Tuples of every page, up to the limit. Keto lets the same one be written twice */
    private async read(filters: GetRelationshipsRequest): Promise<RelationGraph> {
        const tuples = new Map<string, RelationTuple>();
        let pageToken: string | undefined;

        do {
            const { relation_tuples = [], next_page_token } = await this.readApi.getRelationships({
                ...filters,
                pageSize: PAGE_SIZE,
                pageToken,
            });

            relation_tuples.map(toRelationTuple).forEach((tuple) => tuples.set(tupleKey(tuple), tuple));
            pageToken = next_page_token || undefined;
        } while (pageToken && tuples.size < LIMITS.tuples);

        return {
            tuples: [...tuples.values()].slice(0, LIMITS.tuples),
            truncated: !!pageToken || tuples.size > LIMITS.tuples,
        };
    }

    private memorySource(tuples: RelationTuple[]): ITupleSource {
        const answer = (matches: (tuple: RelationTuple) => boolean) => ({
            tuples: tuples.filter(matches),
            truncated: false,
        });

        return {
            into: async (node) => answer((tuple) => nodeKey(objectOf(tuple)) === nodeKey(node)),
            from: async (node) => answer((tuple) => nodeKey(subjectOf(tuple)) === nodeKey(node)),
        };
    }

    private async ketoSource(sample: RelationTuple[]): Promise<ITupleSource> {
        const relations = await this.subjectRelations(sample);

        return {
            into: async (node) =>
                'subjectId' in node
                    ? { tuples: [], truncated: false }
                    : this.read({ namespace: node.namespace, object: node.object }),
            from: async (node) => {
                if ('subjectId' in node) {
                    return this.read({ subjectId: node.subjectId });
                }

                // Keto only finds a subject set by its three parts: each relation is a question
                const answers = await Promise.all(
                    relations(node.namespace).map((relation) =>
                        this.read({
                            subjectSetNamespace: node.namespace,
                            subjectSetObject: node.object,
                            subjectSetRelation: relation,
                        }),
                    ),
                );

                return {
                    tuples: answers.flatMap(({ tuples }) => tuples),
                    truncated: answers.some(({ truncated }) => truncated),
                };
            },
        };
    }

    /** What the subject sets of a namespace can name: what its model declares and what is already used */
    private async subjectRelations(sample: RelationTuple[]) {
        // Without a model there is still what is used
        const model = await this.namespaceService.list().catch(() => []);

        return (namespace: string) => {
            const { relations = [], permissions = [] } = model.find(({ name }) => name === namespace) ?? {};
            const used = sample.flatMap(({ subjectSet }) =>
                subjectSet?.namespace === namespace ? [subjectSet.relation] : [],
            );

            return [...new Set(['', ...relations.map(({ name }) => name), ...permissions, ...used])];
        };
    }
}
