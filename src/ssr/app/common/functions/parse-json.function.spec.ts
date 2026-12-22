import { parseJsonObject } from './parse-json.function';

describe('parseJsonObject', () => {
    describe('parseJsonObject function', () => {
        it.each(['[]', 'null', '1', '"text"'])('should not take %s as an object', (text) => {
            expect(() => parseJsonObject(text)).toThrow(SyntaxError);
        });

        it('should not take broken JSON', () => {
            expect(() => parseJsonObject('{ "team": ')).toThrow(SyntaxError);
        });

        it('should give nothing for an empty text', () => {
            expect(parseJsonObject('  ')).toBeUndefined();
        });

        it('should read an object', () => {
            expect(parseJsonObject('{ "team": "energy" }')).toStrictEqual({ team: 'energy' });
        });
    });
});
