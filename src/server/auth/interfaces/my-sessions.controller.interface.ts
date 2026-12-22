import { Request, Response } from 'express';

import { IHTTPController } from '../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IMySessionsController extends IHTTPController {
    list: (req: Request, res: Response) => Promise<void>;
    revokeOthers: (req: Request, res: Response) => Promise<void>;
    revoke: (req: Request, res: Response) => Promise<void>;
}
