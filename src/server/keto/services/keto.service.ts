import { inject, injectable } from 'inversify';

import { CommonTokens, IEnvironmentService } from '../../crosscutting/common';

import { IKetoCheck } from '../interfaces/keto-check.interface';
import { IKetoService } from '../interfaces/keto.service.interface';

@injectable()
export class KetoService implements IKetoService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'ketoReadUrl'>,
    ) {}

    public async check({ namespace, object, relation, subjectId }: IKetoCheck) {
        const params = new URLSearchParams({ namespace, object, relation, subject_id: subjectId });
        // The /openapi variant always answers 200, denied or not
        const response = await fetch(`${this.environment.ketoReadUrl}/relation-tuples/check/openapi?${params}`);

        if (!response.ok) {
            throw new Error(`Keto check failed with status ${response.status}`);
        }

        const { allowed } = (await response.json()) as { allowed?: boolean };

        return allowed === true;
    }
}
