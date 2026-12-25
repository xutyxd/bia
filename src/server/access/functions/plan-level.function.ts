import { AccessLevel, RelationTuple, RelationTuplePatch } from '../../../package';

import { LEVEL_RELATIONS } from '../consts/areas.const';

/** Who gets the level, as the subject of a tuple, and how its relations end */
export interface ILevelSubject extends Pick<RelationTuple, 'subjectId' | 'subjectSet'> {
    kind: 'user' | 'role';
}

/**
 * What to change so a subject has a level in an area, and only that one: each level includes the previous ones.
 * `current` are the tuples the subject already has in it. A tuple is never deleted and written at the same time,
 * because Keto would leave it deleted
 */
export function planLevel(
    object: string,
    { kind, ...subject }: ILevelSubject,
    level: AccessLevel | 'none',
    current: RelationTuple[],
): RelationTuplePatch {
    const relations = Object.values(LEVEL_RELATIONS).map((relation) => `${relation}_${kind}`);
    const wanted = level === 'none' ? undefined : `${LEVEL_RELATIONS[level]}_${kind}`;
    // Keto lets a tuple be written twice, and deletes every copy at once
    const held = [...new Set(current.map(({ relation }) => relation))].filter((name) => relations.includes(name));

    return [
        ...held
            .filter((relation) => relation !== wanted)
            .map((relation) => ({
                action: 'delete' as const,
                tuple: { namespace: 'Resource', object, relation, ...subject },
            })),
        ...(wanted && !held.includes(wanted)
            ? [{ action: 'insert' as const, tuple: { namespace: 'Resource', object, relation: wanted, ...subject } }]
            : []),
    ];
}
