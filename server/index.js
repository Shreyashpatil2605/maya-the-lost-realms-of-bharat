require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const dialogueRoutes = require('./routes/dialogue');
const questRoutes = require('./routes/quests');
const speechRoutes = require('./routes/speech');
const dmRoutes = require('./routes/dm');
const relationshipRoutes = require('./routes/relationships');
const worldRoutes = require('./routes/world');
const economyRoutes = require('./routes/economy');
const progressionRoutes = require('./routes/progression');
const savesRoutes = require('./routes/saves');
const { MODEL_NAME } = require('./services/sarvamService');

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use('/api/speech/stt', express.json({ limit: '4mb' }));
app.use('/api/saves', express.json({ limit: '256kb' }));
app.use(express.json({ limit: '32kb' }));

app.get('/api/health', (_req, res) => {
  const key = process.env.SARVAM_API_KEY;
  res.json({
    status: 'ok',
    model: MODEL_NAME,
    sarvamConfigured: Boolean(key && key !== 'your_sarvam_api_key_here'),
  });
});

app.use('/api', speechRoutes);
app.use('/api', dialogueRoutes);
app.use('/api', questRoutes);
app.use('/api', dmRoutes);
app.use('/api', relationshipRoutes);
app.use('/api', worldRoutes);
app.use('/api', economyRoutes);
app.use('/api', progressionRoutes);
app.use('/api', savesRoutes);

// Serve built React+Phaser client in production when dist exists
const clientDistPath = path.resolve(__dirname, '../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`MĀYĀ server listening on http://localhost:${PORT}`);
});
