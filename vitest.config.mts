import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Tests of the server and the client of the API. The Angular ones run with `ng test` (angular.json)
export default defineConfig({
    resolve: {
        alias: {
            '@mocks': fileURLToPath(new URL('./mocks', import.meta.url)),
        },
    },
    test: {
        globals: true,
        environment: 'node',
        include: ['src/{package,server}/**/*.spec.ts'],
        mockReset: true,
        coverage: {
            reportsDirectory: 'coverage/server',
            thresholds: {
                lines: 80,
                functions: 80,
                branches: 80,
                statements: 80,
            },
            provider: 'v8',
            reporter: ['text', 'html', 'cobertura', 'clover'],
            include: ['src/{package,server}/**/*.ts'],
            exclude: [
                '**/*.spec.ts',
                '**/*.interface.ts',
                '**/*.enum.ts',
                '**/*.type.ts',
                '**/*.tokens.ts',
                '**/*.json',
                '**/index.ts',
                '**/*main.server.ts',
                '**/*server.ts',
            ],
        },
    },
});
