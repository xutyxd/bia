import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IOAuth2ClientController extends IHTTPController {
    get: (req: Request, res: Response) => Promise<void>;
    update: (req: Request, res: Response) => Promise<void>;
    delete: (req: Request, res: Response) => Promise<void>;
    rotateSecret: (req: Request, res: Response) => Promise<void>;
    revokeTokens: (req: Request, res: Response) => Promise<void>;
}
