import { AuditAction } from '../types/audit-action.type';

/** What only the controller knows of an action. Never secrets nor values of the traits: only what identifies it */
export interface IAuditDetails {
    /** When it is more exact than the one of the route */
    action?: AuditAction;
    [field: string]: unknown;
}
