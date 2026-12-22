import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface ISubjectController extends IHTTPController {
    listConsents: (req: Request, res: Response) => Promise<void>;
    revokeConsents: (req: Request, res: Response) => Promise<void>;
    revokeLoginSessions: (req: Request, res: Response) => Promise<void>;
}
