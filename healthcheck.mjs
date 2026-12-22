import http from 'http';

const req = http.request(
    { host: 'localhost', port: process.env.SERVER_PORT, path: '/health-check', timeout: 3000 },
    (res) => process.exit(res.statusCode === 200 ? 0 : 1),
);
req.on('error', () => process.exit(1));
req.on('timeout', () => process.exit(1));
req.end();
