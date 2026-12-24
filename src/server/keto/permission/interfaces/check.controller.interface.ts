import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface ICheckController extends IHTTPController {
    check: (req: Request, res: Response) => Promise<void>;
    checkBatch: (req: Request, res: Response) => Promise<void>;
}
