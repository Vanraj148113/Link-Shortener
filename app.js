const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const linkRoutes = require('./routes/links');
const redirectRoutes = require('./routes/redirect');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 60 }), linkRoutes);
app.use('/', redirectRoutes);

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON body.' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
