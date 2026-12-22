import en from './en.json';
import es from './es.json';

type Tree = { [key: string]: string | Tree };

const flat = (tree: Tree, prefix = ''): Record<string, string> =>
    Object.entries(tree).reduce<Record<string, string>>((keys, [key, value]) => {
        return typeof value === 'string'
            ? { ...keys, [`${prefix}${key}`]: value }
            : { ...keys, ...flat(value, `${prefix}${key}.`) };
    }, {});

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map(([, name]) => name).sort();

/** Messages of Kratos are only in Spanish: in English the screens show the text Kratos sends */
const { kratos: _kratos, ...spanish } = es as Tree;
const english = flat(en as Tree);

describe('translations', () => {
    it('should have the same keys in every language', () => {
        expect(Object.keys(english).sort()).toStrictEqual(Object.keys(flat(spanish)).sort());
    });

    it('should use the same placeholders in every language', () => {
        for (const [key, text] of Object.entries(flat(spanish))) {
            expect(placeholders(english[key]), key).toStrictEqual(placeholders(text));
        }
    });
});
