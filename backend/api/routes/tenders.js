const express = require('express');
const db = require('../../db');

const router = express.Router();

/**
 * GET /api/tenders
 * Fetch all tenders with optional filtering
 */
router.get('/', async (req, res) => {
  try {
    const { source, status, minValue, maxValue, daysUntilDeadline, services, limit = 50, offset = 0 } = req.query;
    
    let query = 'SELECT * FROM tenders WHERE 1=1';
    const params = [];
    let paramCount = 1;
    
    // Filters
    if (source) {
      query += ` AND source = $${paramCount}`;
      params.push(source);
      paramCount++;
    }
    
    if (status) {
      query += ` AND status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }
    
    if (minValue) {
      query += ` AND value >= $${paramCount}`;
      params.push(parseFloat(minValue));
      paramCount++;
    }
    
    if (maxValue) {
      query += ` AND value <= $${paramCount}`;
      params.push(parseFloat(maxValue));
      paramCount++;
    }
    
    if (daysUntilDeadline) {
      query += ` AND days_until_deadline <= $${paramCount}`;
      params.push(parseInt(daysUntilDeadline));
      paramCount++;
    }
    
    if (services) {
      const serviceArray = Array.isArray(services) ? services : [services];
      query += ` AND required_services && $${paramCount}`;
      params.push(serviceArray);
      paramCount++;
    }
    
    // Sort and paginate
    query += ` ORDER BY deadline DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit), parseInt(offset));
    
    const result = await db.query(query, params);
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM tenders WHERE 1=1';
    const countParams = [];
    let countParamCount = 1;
    
    if (source) {
      countQuery += ` AND source = $${countParamCount}`;
      countParams.push(source);
      countParamCount++;
    }
    if (status) {
      countQuery += ` AND status = $${countParamCount}`;
      countParams.push(status);
      countParamCount++;
    }
    
    const countResult = await db.query(countQuery, countParams);
    
    res.json({
      tenders: result.rows,
      total: parseInt(countResult.rows[0].total),
      limit: parseInt(limit),
      offset: parseInt(offset),
    });
    
  } catch (error) {
    console.error('Error fetching tenders:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/tenders/:id
 * Fetch single tender details
 */
router.get('/:id', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM tenders WHERE id = $1', [req.params.id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tender not found' });
    }
    
    res.json(result.rows[0]);
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/tenders/stats/summary
 * Get tender statistics
 */
router.get('/stats/summary', async (req, res) => {
  try {
    const stats = await db.query(`
      SELECT 
        COUNT(*) as total_tenders,
        COUNT(DISTINCT source) as unique_sources,
        COUNT(DISTINCT organization) as unique_organizations,
        AVG(value) as avg_value,
        MIN(value) as min_value,
        MAX(value) as max_value,
        SUM(value) as total_value
      FROM tenders
      WHERE status = 'open'
    `);
    
    const bySource = await db.query(`
      SELECT source, COUNT(*) as count, SUM(value) as total_value
      FROM tenders
      WHERE status = 'open'
      GROUP BY source
      ORDER BY count DESC
    `);
    
    const byOrganization = await db.query(`
      SELECT organization, COUNT(*) as count, SUM(value) as total_value
      FROM tenders
      WHERE status = 'open'
      GROUP BY organization
      ORDER BY count DESC
      LIMIT 10
    `);
    
    res.json({
      overall: stats.rows[0],
      bySource: bySource.rows,
      byOrganization: byOrganization.rows,
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
