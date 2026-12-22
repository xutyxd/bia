import { KetoNamespace } from '../../../../package';

type Relation = KetoNamespace['relations'][number];

const CLASS = /class\s+(\w+)\s+implements\s+Namespace\s*\{/g;
const RELATED = /\brelated\s*:\s*\{/;
const PERMITS = /\bpermits\s*=\s*\{/;
/** `name: (A | B)[]` and `"name.with.dots": SubjectSet<A, "rel">[]` */
const RELATION = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:\s*(.+?)\s*[,;]?\s*$/gm;
/** `name: (ctx: Context): boolean =>` */
const PERMISSION = /(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$]*))\s*:\s*\(\s*ctx\b/g;
const SUBJECT_SET = /^SubjectSet\s*<\s*(\w+)\s*,\s*["']([^"']+)["']\s*>$/;

/** Text inside the braces that open at `start` */
function block(text: string, start: number) {
    let depth = 0;

    for (let index = start; index < text.length; index++) {
        if (text[index] === '{') {
            depth++;
        } else if (text[index] === '}' && --depth === 0) {
            return text.slice(start + 1, index);
        }
    }

    return text.slice(start + 1);
}

function inside(body: string, pattern: RegExp) {
    const match = pattern.exec(body);

    return match ? block(body, match.index + match[0].length - 1) : '';
}

function subjects(types: string): Relation['subjects'] {
    return types
        .replace(/\[\]$/, '')
        .replace(/^\((.*)\)$/, '$1')
        .split('|')
        .map((type) => type.trim())
        .filter(Boolean)
        .map((type) => {
            const [, namespace, relation] = type.match(SUBJECT_SET) || [];

            return namespace ? { namespace, relation } : { namespace: type };
        });
}

/**
 * Namespaces of an Ory Permission Language file, with what each relation accepts and the permissions it computes.
 * Keto does not tell them: without this, a typo in a relation is just a check that says no
 */
export function parseOpl(source: string): KetoNamespace[] {
    const text = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:"'])\/\/.*$/gm, '$1');

    return [...text.matchAll(CLASS)].map((match) => {
        const body = block(text, match.index + match[0].length - 1);
        const relations = [...inside(body, RELATED).matchAll(RELATION)].map(([, double, single, plain, types]) => ({
            name: double ?? single ?? plain,
            subjects: subjects(types),
        }));
        const permissions = [...inside(body, PERMITS).matchAll(PERMISSION)].map(
            ([, double, single, plain]) => double ?? single ?? plain,
        );

        return { name: match[1], relations, permissions };
    });
}
