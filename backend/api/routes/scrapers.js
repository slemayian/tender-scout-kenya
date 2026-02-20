const express = require('express');
const scraperOrchestrator = require('../../services/scraperOrchestrator');

const router = express.Router();

/**
 * GET /api/scrapers/status
 * Get scraper status
 */
router.get('/status', async (req, res) => {
  try {
    const status = await scraperOrchestrator.getStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/scrapers/run-now
 * Trigger scrapers to run immediately
 */
router.post('/run-now', async (req, res) => {
  try {
    // Run in background (don't wait for completion)
    scraperOrchestrator.runNow().catch(err => console.error('Scraper error:', err));
    
    res.json({
      message: 'Scraper started',
      status: 'running',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
