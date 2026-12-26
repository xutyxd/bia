import { NextFunction, Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IOAuth2PageController extends IHTTPController {
    login: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    registration: (req: Request, res: Response) => void;
    consent: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    logout: (req: Request, res: Response, next: NextFunction) => Promise<void>;
}
