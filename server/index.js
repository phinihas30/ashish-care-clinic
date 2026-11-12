import { createApp } from './app.js';

const port = Number(process.env.API_PORT ?? 4174);
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('API_PORT must be a valid port between 1024 and 65535.');
}

createApp().listen(port, '127.0.0.1', () => {
  console.log(`Ashish Care local API listening at http://127.0.0.1:${port}`);
});
