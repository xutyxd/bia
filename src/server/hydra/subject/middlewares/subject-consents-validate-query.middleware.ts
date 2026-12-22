import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { consentsQuery } from '../schemas';

export class SubjectConsentsValidateQuery extends ValidateQuery {
    constructor() {
        super(consentsQuery);
    }
}
