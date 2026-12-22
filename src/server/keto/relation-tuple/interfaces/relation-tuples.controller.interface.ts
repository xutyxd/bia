import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IRelationTuplesController extends IHTTPController {
    list: (req: Request, res: Response) => Promise<void>;
    create: (req: Request, res: Response) => Promise<void>;
    patch: (req: Request, res: Response) => Promise<void>;
}
