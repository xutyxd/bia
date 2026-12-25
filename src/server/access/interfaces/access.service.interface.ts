import {
    Access,
    AccessAreaName,
    AccessIdentity,
    AccessLevels,
    AccessUpdate,
    RelationTuplePatch,
} from '../../../package';

/** What changes something is split in two: the tuples to change, to decide who can do it, and doing it */
export interface IAccessService {
    /** Everything or, with `areas`, only those ones */
    get: (areas?: AccessAreaName[]) => Promise<Access>;
    search: (search: string) => Promise<AccessIdentity[]>;
    /** Rejected with an UnknownProfileError when it names a profile that does not exist */
    planIdentity: (identityId: string, update: AccessUpdate) => Promise<RelationTuplePatch>;
    planProfile: (profile: string, levels: AccessLevels) => Promise<RelationTuplePatch>;
    planProfileDeletion: (profile: string) => Promise<RelationTuplePatch>;
    apply: (changes: RelationTuplePatch) => Promise<void>;
}
