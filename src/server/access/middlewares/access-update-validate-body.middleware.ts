import { ValidateBody } from '../../crosscutting/common/middlewares';

import { update } from '../schemas';

export class AccessUpdateValidateBody extends ValidateBody {
    constructor() {
        super(update);
    }
}
