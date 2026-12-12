const path = require('node:path');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'velvet-reel.sqlite');

const app = createApp({ dbPath: DB_PATH, seed: true });

app.listen(PORT, () => {
  console.log(`Velvet & Reel API listening on http://localhost:${PORT}`);
});
