import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IOAuth2FlowController extends IHTTPController {
    getLogin: (req: Request, res: Response) => Promise<void>;
    acceptLogin: (req: Request, res: Response) => Promise<void>;
    rejectLogin: (req: Request, res: Response) => Promise<void>;
    getConsent: (req: Request, res: Response) => Promise<void>;
    acceptConsent: (req: Request, res: Response) => Promise<void>;
    rejectConsent: (req: Request, res: Response) => Promise<void>;
    getLogout: (req: Request, res: Response) => Promise<void>;
    acceptLogout: (req: Request, res: Response) => Promise<void>;
    rejectLogout: (req: Request, res: Response) => Promise<void>;
}
