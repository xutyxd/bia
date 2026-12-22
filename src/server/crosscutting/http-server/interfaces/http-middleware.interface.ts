import { NextFunction, Request, Response } from 'express';

export interface IHTTPMiddleware {
    handle: (request: Request, response: Response, next: NextFunction) => void;
}
