import { NextFunction, Request, Response } from 'express';

export interface IErrorHandler {
    handle: (error: unknown, request: Request, response: Response, next: NextFunction) => void;
}
