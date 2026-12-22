import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { check } from '../schemas';

export class CheckValidateBody extends ValidateBody {
    constructor() {
        super(check);
    }
}
