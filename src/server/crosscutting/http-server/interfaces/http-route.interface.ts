import { NextFunction, Request, Response } from 'express';

import { EHTTPMethod } from '../enums/http-method.enum';
import { IHTTPMiddleware } from './http-middleware.interface';

export interface IHTTPRoute {
    path?: string;
    method: EHTTPMethod;
    action: (request: Request, response: Response, next: NextFunction) => void;
    middlewares?: {
        before?: IHTTPMiddleware[];
        after?: IHTTPMiddleware[];
    };
}
