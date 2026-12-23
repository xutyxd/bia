import { NextFunction, Request, Response } from 'express';

import { Permission } from '../../../../package';

import { EHTTPMethod } from '../enums/http-method.enum';
import { IHTTPMiddleware } from './http-middleware.interface';

export interface IHTTPRoute {
    path?: string;
    method: EHTTPMethod;
    action: (request: Request, response: Response, next: NextFunction) => void;
    /** Who can call it, below /api/admin. Without it, only administrators */
    permission?: Permission;
    middlewares?: {
        before?: IHTTPMiddleware[];
        after?: IHTTPMiddleware[];
    };
}
