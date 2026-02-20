const puppeteer = require('puppeteer');
const { normalizeTender, extractAmount, parseDate } = require('../utils/helpers');

/**
 * e-Government Kenya Tenders Portal Scraper
 * Source: https://www.tenders.go.ke
 */

const scraperConfig = {
  name: 'e-Government Kenya',
  source: 'egov-kenya',
  url: 'https://www.tenders.go.ke',
  frequency: 'daily',
};

/**
 * Scrape e-Government Kenya tenders portal
 * Note: Actual selectors may need adjustment if website structure changes
 */
async function scrape() {
  let browser;
  try {
    console.log(`[${scraperConfig.name}] Starting scrape...`);
    
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');
    
    // Navigate to tenders page
    console.log(`[${scraperConfig.name}] Navigating to ${scraperConfig.url}...`);
    await page.goto(scraperConfig.url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Wait for content to load
    await page.waitForSelector('[data-tender], .tender-item, .tender, [class*="tender"]', {
      timeout: 10000,
    }).catch(() => {
      console.log(`[${scraperConfig.name}] Standard tender selectors not found, trying fallback...`);
    });
    
    // Extract tender data
    const tenders = await page.evaluate(() => {
      const items = [];
      
      // Try multiple selector patterns
      const selectors = [
        '[data-tender]',
        '.tender-item',
        '.tender-row',
        'tr[data-tender-id]',
        'article[class*="tender"]',
      ];
      
      let elements = [];
      for (const selector of selectors) {
        elements = document.querySelectorAll(selector);
        if (elements.length > 0) break;
      }
      
      elements.forEach((el, index) => {
        try {
          const item = {
            sourceId: el.getAttribute('data-tender-id') || el.getAttribute('id') || `tender-${index}`,
            title: el.querySelector('[class*="title"], h2, h3, a')?.textContent?.trim() || 'Untitled',
            organization: el.querySelector('[class*="organization"], [class*="org"], .agency')?.textContent?.trim() || 'Unknown',
            value: el.querySelector('[class*="value"], [class*="amount"], [class*="budget"]')?.textContent?.trim() || '0',
            deadline: el.querySelector('[class*="deadline"], [class*="date"], time')?.textContent?.trim() || el.getAttribute('data-deadline') || '',
            description: el.querySelector('[class*="description"], p')?.textContent?.trim() || '',
            url: el.querySelector('a')?.href || window.location.href,
          };
          
          if (item.title !== 'Untitled') {
            items.push(item);
          }
        } catch (e) {
          console.error('Error parsing element:', e);
        }
      });
      
      return items;
    });
    
    console.log(`[${scraperConfig.name}] Found ${tenders.length} tenders`);
    
    await browser.close();
    
    // Normalize tenders
    return tenders.map(t => normalizeTender({
      sourceId: t.sourceId,
      title: t.title,
      organization: t.organization,
      value: extractAmount(t.value),
      deadline: t.deadline,
      description: t.description,
      url: t.url,
      announcementDate: null,
      requiredServices: extractServices(t.title + ' ' + t.description),
      organizationType: 'government',
    }, scraperConfig.source));
    
  } catch (error) {
    console.error(`[${scraperConfig.name}] Error:`, error.message);
    if (browser) await browser.close();
    return [];
  }
}

/**
 * Extract service categories from tender text
 */
function extractServices(text) {
  const services = [];
  const keywords = {
    'event-management': ['event management', 'event planning', 'organizing'],
    'tent-hire': ['tent', 'marquee', 'gazebo', 'canopy'],
    'chair-hire': ['chair', 'seating', 'table'],
    'av-equipment': ['audio', 'visual', 'sound', 'projection', 'av'],
    'catering': ['catering', 'food', 'beverage', 'meals'],
    'staffing': ['staff', 'personnel', 'labor', 'workers'],
    'logistics': ['logistics', 'transportation', 'delivery'],
  };
  
  const lowerText = text.toLowerCase();
  for (const [service, keywords_list] of Object.entries(keywords)) {
    if (keywords_list.some(kw => lowerText.includes(kw))) {
      services.push(service);
    }
  }
  
  return services;
}

module.exports = {
  ...scraperConfig,
  scrape,
};
