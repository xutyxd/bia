import { Request, Response } from 'express';

import { IHTTPController } from '../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IAccessController extends IHTTPController {
    get: (req: Request, res: Response) => Promise<void>;
    search: (req: Request, res: Response) => Promise<void>;
    update: (req: Request, res: Response) => Promise<void>;
    saveProfile: (req: Request, res: Response) => Promise<void>;
    deleteProfile: (req: Request, res: Response) => Promise<void>;
}
