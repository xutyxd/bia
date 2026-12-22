import { IKetoCheck } from './keto-check.interface';

export interface IKetoService {
    check: (check: IKetoCheck) => Promise<boolean>;
}
