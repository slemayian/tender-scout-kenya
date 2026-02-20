/**
 * Scraper Registry
 * Central list of all available scrapers
 */

const egovKenya = require('./egovKenya');
// Add more scrapers as we build them
// const usaidKenya = require('./usaidKenya');
// const gizKenya = require('./gizKenya');
// const nairobiCounty = require('./nairobiCounty');

const scrapers = [
  egovKenya,
  // usaidKenya,
  // gizKenya,
  // nairobiCounty,
  // ... more scrapers
];

module.exports = scrapers;
