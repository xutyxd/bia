/**
 * Builds the client of the API (`src/package`), what other frontends install as @litline/bia.
 *   dist/package/index.js        ESM bundle, without its dependencies
 *   dist/package/types           declarations, with the ones of the contract
 *   dist/package/package.json    the published one
 *   dist/package/README.md       the page of the package in npm
 *   dist/package/LICENSE
 */
import { execFileSync } from 'node:child_process';
import { cpSync, globSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { build } from 'esbuild';

const OUT = 'dist/package';

rmSync(OUT, { recursive: true, force: true });

await build({
    entryPoints: ['src/package/index.ts'],
    outfile: `${OUT}/index.js`,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    packages: 'external',
    sourcemap: true,
});

execFileSync('tsc', ['-p', 'tsconfig.package.json'], { stdio: 'inherit' });
// tsc does not copy declarations
cpSync('src/openapi/specification.d.ts', `${OUT}/types/openapi/specification.d.ts`);

// Projects with `moduleResolution: nodenext` need the extension in relative imports
for (const file of globSync(`${OUT}/types/**/*.d.ts`)) {
    const types = readFileSync(file, 'utf8');
    writeFileSync(file, types.replace(/(from |import\()(['"])(\.[^'"]+)\2/g, '$1$2$3.js$2'));
}

cpSync('src/package/package.json', `${OUT}/package.json`);
cpSync('src/package/README.md', `${OUT}/README.md`);
cpSync('LICENSE', `${OUT}/LICENSE`);

console.log(`Client built in ${OUT}`);
