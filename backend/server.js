require('dotenv').config();
const app = require('./app');
const scraperOrchestrator = require('./services/scraperOrchestrator');

const PORT = process.env.API_PORT || 3001;

const server = app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🎯 TENDER SCOUT SERVER STARTING');
  console.log('='.repeat(60));
  console.log(`✅ API listening on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 Tenders: http://localhost:${PORT}/api/tenders`);
  console.log(`⚙️  Scraper status: http://localhost:${PORT}/api/scrapers/status`);
  console.log('='.repeat(60) + '\n');
  
  // Schedule daily scraper run
  scraperOrchestrator.scheduleDailyRun();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down...');
  server.close();
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down...');
  server.close();
});
