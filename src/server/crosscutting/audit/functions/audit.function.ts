import { Response } from 'express';

import { IAuditDetails } from '../interfaces/audit-details.interface';

/**
 * Details of the action that is being answered, for a route with `audit`. One line is written for each: several when
 * the request does several things, and none, without arguments, when it did nothing in the end
 */
export function audit(response: Response, ...details: IAuditDetails[]) {
    response.locals['audit'] = details;
}
