import { Identity, Session } from '../../../package';

/** Session of the request, always with its identity */
export interface ICurrentSession extends Session {
    identity: Identity;
}
