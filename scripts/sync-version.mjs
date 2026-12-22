/**
 * Writes the version of a release in every file that carries it (semantic-release, step prepare).
 *   node scripts/sync-version.mjs 1.2.3 package.json src/package/package.json src/openapi/definition.json
 * package.json files take it at `version`; the OpenAPI definition at `info.version`.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const [version, ...files] = process.argv.slice(2);

if (!version || !files.length) {
    console.error('Usage: node scripts/sync-version.mjs <version> <file.json>...');
    process.exit(1);
}

for (const file of files) {
    const json = JSON.parse(readFileSync(file, 'utf8'));

    if (json.openapi) {
        json.info.version = version;
    } else {
        json.version = version;
    }

    writeFileSync(file, `${JSON.stringify(json, null, 4)}\n`);
    console.log(`${file} → ${version}`);
}
