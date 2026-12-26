import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlBadge } from '@litline/design/badge';
import { LlColor } from '@litline/design/core';

import { ExpandTree } from '@package';

import { TupleSubject } from '../tuple-subject/tuple-subject';

/** Who has it is lit; what takes it away, in red */
const TONES: Partial<Record<ExpandTree['type'], LlColor>> = {
    intersection: 'info',
    exclusion: 'error',
    not: 'error',
    leaf: 'success',
};

/** A node of the tree Keto expands, and its children */
@Component({
    selector: 'app-expand-node',
    imports: [LlBadge, ExpandNode, TranslocoPipe, TupleSubject],
    templateUrl: './expand-node.html',
    styleUrl: './expand-node.scss',
})
export class ExpandNode {
    public readonly node = input.required<ExpandTree>();

    protected tone(type: ExpandTree['type']) {
        return TONES[type] ?? 'neutral';
    }
}
