const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

/**
 * Extract numeric value from text like "KES 1,200,000" or "1.2M"
 */
function extractAmount(text) {
  if (!text) return null;
  
  // Handle "M" for million
  if (text.includes('M')) {
    const match = text.match(/(\d+\.?\d*)\s*M/i);
    if (match) return parseFloat(match[1]) * 1000000;
  }
  
  // Handle "K" for thousand
  if (text.includes('K')) {
    const match = text.match(/(\d+\.?\d*)\s*K/i);
    if (match) return parseFloat(match[1]) * 1000;
  }
  
  // Handle regular numbers with comma separators
  const cleaned = text.replace(/[^\d.-]/g, '');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

/**
 * Parse date from various formats
 */
function parseDate(dateString) {
  if (!dateString) return null;
  try {
    return new Date(dateString);
  } catch (e) {
    console.warn('Could not parse date:', dateString);
    return null;
  }
}

/**
 * Calculate days until deadline
 */
function daysUntilDeadline(deadline) {
  if (!deadline) return null;
  const now = new Date();
  const diff = deadline - now;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Generate hash for deduplication
 */
function getTenderHash(tender) {
  const key = `${tender.title}|${tender.organization}|${tender.value}`;
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Generate unique ID for tender
 */
function generateTenderId(source, sourceId) {
  return `${source}-${sourceId || uuidv4().slice(0, 8)}`;
}

/**
 * Normalize tender data to standard format
 */
function normalizeTender(rawTender, source) {
  const deadline = parseDate(rawTender.deadline);
  const id = generateTenderId(source, rawTender.sourceId);
  const hash = getTenderHash(rawTender);
  
  return {
    id,
    source,
    source_id: rawTender.sourceId,
    title: rawTender.title || 'Untitled Tender',
    description: rawTender.description,
    organization: rawTender.organization,
    organization_type: rawTender.organizationType || 'government',
    value: rawTender.value,
    currency: 'KES',
    budget_estimate: rawTender.value,
    announcement_date: parseDate(rawTender.announcementDate),
    deadline: deadline,
    days_until_deadline: daysUntilDeadline(deadline),
    expires_at: deadline ? new Date(deadline.getTime() + 24*60*60*1000) : null,
    required_services: rawTender.requiredServices || [],
    url: rawTender.url,
    document_url: rawTender.documentUrl,
    status: 'open',
    hash,
    scraped_at: new Date(),
  };
}

/**
 * Log scraper activity
 */
async function logScraperActivity(db, scraperName, status, foundCount, storedCount, error = null) {
  try {
    await db.query(`
      INSERT INTO scraper_logs (scraper_name, status, tenders_found, tenders_stored, error_message, started_at, completed_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [scraperName, status, foundCount, storedCount, error, new Date(), new Date()]);
  } catch (e) {
    console.error('Failed to log scraper activity:', e);
  }
}

module.exports = {
  extractAmount,
  parseDate,
  daysUntilDeadline,
  getTenderHash,
  generateTenderId,
  normalizeTender,
  logScraperActivity,
};
