import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Color } from '@xutyxd/shell-84/core';

import { ExpandTree } from '@package';

import { TupleSubject } from '../tuple-subject/tuple-subject';

const TONES: Partial<Record<ExpandTree['type'], S84Color>> = {
    union: 'primary',
    intersection: 'secondary',
    exclusion: 'error',
    not: 'error',
    leaf: 'tertiary',
};

/** A node of the tree Keto expands, and its children */
@Component({
    selector: 'app-expand-node',
    imports: [S84Badge, ExpandNode, TranslocoPipe, TupleSubject],
    templateUrl: './expand-node.html',
    styleUrl: './expand-node.scss',
})
export class ExpandNode {
    public readonly node = input.required<ExpandTree>();

    protected tone(type: ExpandTree['type']) {
        return TONES[type] ?? 'neutral';
    }
}
