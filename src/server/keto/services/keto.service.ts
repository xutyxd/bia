import { inject, injectable } from 'inversify';

import { CommonTokens, IEnvironmentService } from '../../crosscutting/common';

import { IKetoCheck } from '../interfaces/keto-check.interface';
import { IKetoService } from '../interfaces/keto.service.interface';

/** Most checks Keto accepts in one call, by default (`limit.max_batch_check_size`) */
const BATCH_SIZE = 10;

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

    public async checkAll(checks: IKetoCheck[]) {
        const batches: IKetoCheck[][] = [];

        for (let start = 0; start < checks.length; start += BATCH_SIZE) {
            batches.push(checks.slice(start, start + BATCH_SIZE));
        }

        return (await Promise.all(batches.map((batch) => this.checkBatch(batch)))).flat();
    }

    private async checkBatch(checks: IKetoCheck[]) {
        const response = await fetch(`${this.environment.ketoReadUrl}/relation-tuples/batch/check`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                tuples: checks.map(({ subjectId, ...check }) => ({ ...check, subject_id: subjectId })),
            }),
        });

        if (!response.ok) {
            throw new Error(`Keto batch check failed with status ${response.status}`);
        }

        const { results } = (await response.json()) as { results?: { allowed?: boolean }[] };

        // A result can bring its own error, when the model does not have the namespace or the relation: denied
        return checks.map((_, index) => results?.[index]?.allowed === true);
    }
}
