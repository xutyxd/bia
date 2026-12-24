import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { checkBatch } from '../schemas';

export class CheckBatchValidateBody extends ValidateBody {
    constructor() {
        super(checkBatch);
    }
}
