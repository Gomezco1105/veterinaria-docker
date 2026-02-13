const http = require('http');
const app = require('../src/app');

const server = app.listen(0, () => {
  const { port } = server.address();
  http.get(`http://localhost:${port}/health`, (res) => {
    let data = '';
    res.on('data', (chunk) => {
      data += chunk;
    });
    res.on('end', () => {
      const ok = res.statusCode === 200 && data.includes('ok');
      console.log(ok ? 'healthcheck ok' : 'healthcheck failed');
      server.close(() => process.exit(ok ? 0 : 1));
    });
  }).on('error', (err) => {
    console.error(err);
    server.close(() => process.exit(1));
  });
});
