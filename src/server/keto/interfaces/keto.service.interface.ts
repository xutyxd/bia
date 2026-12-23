import { IKetoCheck } from './keto-check.interface';

export interface IKetoService {
    check: (check: IKetoCheck) => Promise<boolean>;
    /** Answers in the same order */
    checkAll: (checks: IKetoCheck[]) => Promise<boolean[]>;
}
