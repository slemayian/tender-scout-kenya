const cron = require('node-cron');
const db = require('../db');
const scrapers = require('../scrapers');
const { getTenderHash, logScraperActivity } = require('../utils/helpers');

/**
 * Scraper Orchestrator
 * Manages running all scrapers and storing results
 */

class ScraperOrchestrator {
  constructor() {
    this.isRunning = false;
  }

  /**
   * Run all scrapers once (manual trigger)
   */
  async runNow() {
    if (this.isRunning) {
      console.log('⚠️ Scraper already running');
      return;
    }
    
    this.isRunning = true;
    console.log('\n' + '='.repeat(60));
    console.log('🚀 STARTING TENDER SCAN - ' + new Date().toISOString());
    console.log('='.repeat(60));
    
    let totalFound = 0;
    let totalStored = 0;
    
    for (const scraperModule of scrapers) {
      await this.runScraper(scraperModule, (found, stored) => {
        totalFound += found;
        totalStored += stored;
      });
    }
    
    console.log('='.repeat(60));
    console.log(`✅ SCAN COMPLETE: ${totalFound} found, ${totalStored} stored`);
    console.log('='.repeat(60) + '\n');
    
    this.isRunning = false;
  }

  /**
   * Run a single scraper
   */
  async runScraper(scraperModule, onComplete) {
    const startTime = new Date();
    
    try {
      console.log(`\n[${scraperModule.name}] Starting...`);
      
      // Run scraper
      const tenders = await scraperModule.scrape();
      console.log(`[${scraperModule.name}] Scraped ${tenders.length} tenders`);
      
      // Store tenders
      let stored = 0;
      let duplicates = 0;
      
      for (const tender of tenders) {
        try {
          // Check if tender already exists (by hash or source_id)
          const existing = await db.query(
            'SELECT id FROM tenders WHERE hash = $1 OR (source = $2 AND source_id = $3)',
            [tender.hash, tender.source, tender.source_id]
          );
          
          if (existing.rows.length > 0) {
            // Update existing tender
            await db.query(`
              UPDATE tenders SET 
                title = $1,
                description = $2,
                value = $3,
                deadline = $4,
                days_until_deadline = $5,
                last_updated = NOW()
              WHERE id = $6
            `, [tender.title, tender.description, tender.value, tender.deadline, tender.days_until_deadline, existing.rows[0].id]);
            duplicates++;
          } else {
            // Insert new tender
            await db.query(`
              INSERT INTO tenders (
                id, source, source_id, title, description, organization, 
                organization_type, value, currency, deadline, days_until_deadline,
                required_services, url, document_url, status, hash, scraped_at, expires_at
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
            `, [
              tender.id,
              tender.source,
              tender.source_id,
              tender.title,
              tender.description,
              tender.organization,
              tender.organization_type,
              tender.value,
              tender.currency,
              tender.deadline,
              tender.days_until_deadline,
              tender.required_services,
              tender.url,
              tender.document_url,
              tender.status,
              tender.hash,
              tender.scraped_at,
              tender.expires_at,
            ]);
            stored++;
          }
        } catch (err) {
          console.error(`[${scraperModule.name}] Error storing tender:`, err.message);
        }
      }
      
      console.log(`[${scraperModule.name}] Stored: ${stored} new, ${duplicates} updated`);
      
      // Log success
      await logScraperActivity(db, scraperModule.name, 'success', tenders.length, stored);
      
      if (onComplete) onComplete(tenders.length, stored);
      
    } catch (error) {
      console.error(`[${scraperModule.name}] ❌ Error:`, error.message);
      await logScraperActivity(db, scraperModule.name, 'error', 0, 0, error.message);
      if (onComplete) onComplete(0, 0);
    }
  }

  /**
   * Schedule scraper to run daily at 6am
   */
  scheduleDailyRun() {
    console.log('📅 Scheduling daily tender scan at 6:00 AM...');
    cron.schedule('0 6 * * *', () => {
      console.log('🔔 Scheduled scan triggered');
      this.runNow();
    });
  }

  /**
   * Get scraper status
   */
  async getStatus() {
    const latestRun = await db.query(`
      SELECT * FROM scraper_logs 
      ORDER BY completed_at DESC 
      LIMIT 1
    `);
    
    const stats = await db.query(`
      SELECT source, COUNT(*) as count, MAX(scraped_at) as latest
      FROM tenders
      GROUP BY source
      ORDER BY latest DESC
    `);
    
    return {
      lastRun: latestRun.rows[0] || null,
      stats: stats.rows,
      isRunning: this.isRunning,
    };
  }
}

module.exports = new ScraperOrchestrator();
