/** A tuple while it is written: both kinds of subject, one used */
export interface ITupleDraft {
    namespace: string;
    object: string;
    relation: string;
    subjectMode: 'id' | 'set';
    subjectId: string;
    subjectSetNamespace: string;
    subjectSetObject: string;
    subjectSetRelation: string;
}
