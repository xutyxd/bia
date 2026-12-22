import { ConsentSessionPage } from '../../../../package';

export interface ISubjectService {
    listConsents: (subject: string, pageToken?: string) => Promise<ConsentSessionPage>;
    /** Without client, every consent of the subject */
    revokeConsents: (subject: string, clientId?: string) => Promise<void>;
    revokeLoginSessions: (subject: string) => Promise<void>;
}
