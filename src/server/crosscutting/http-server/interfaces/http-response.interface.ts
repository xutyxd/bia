import { Response } from 'express';
import { IHTTPHeader } from './http-header.interface';

export interface IHTTPResponse<T> {
    code: number;
    headers: IHTTPHeader[];
    data?: T;
    reply(response: Response): Promise<void> | void;
}
