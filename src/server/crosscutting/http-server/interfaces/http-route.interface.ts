import { NextFunction, Request, Response } from 'express';

import { Permission } from '../../../../package';

import { AuditAction } from '../../audit/types/audit-action.type';
import { EHTTPMethod } from '../enums/http-method.enum';
import { IHTTPMiddleware } from './http-middleware.interface';

export interface IHTTPRoute {
    path?: string;
    method: EHTTPMethod;
    action: (request: Request, response: Response, next: NextFunction) => void;
    /** Who can call it, below /api/admin: any of them is enough. Without it, only administrators */
    permission?: Permission | Permission[];
    /** What it does, when who calls it has to be written in the logs */
    audit?: AuditAction;
    middlewares?: {
        before?: IHTTPMiddleware[];
        after?: IHTTPMiddleware[];
    };
}
