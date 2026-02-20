const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
});

async function setupDatabase() {
  try {
    console.log('Connecting to PostgreSQL...');
    await client.connect();
    
    // Create database if not exists
    console.log('Creating database if not exists...');
    await client.query(`CREATE DATABASE ${process.env.DB_NAME} TEMPLATE template0`).catch(err => {
      if (err.code === '42P04') {
        console.log('Database already exists');
      } else {
        throw err;
      }
    });
    
    await client.end();
    
    // Connect to the new database
    const dbClient = new Client({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
    });
    
    await dbClient.connect();
    console.log('Connected to tender_scout database');
    
    // Create tables
    console.log('Creating tables...');
    
    await dbClient.query(`
      CREATE TABLE IF NOT EXISTS tenders (
        id VARCHAR(50) PRIMARY KEY,
        source VARCHAR(50) NOT NULL,
        source_id VARCHAR(100),
        
        title TEXT NOT NULL,
        description TEXT,
        organization VARCHAR(255),
        organization_type VARCHAR(50),
        
        value DECIMAL(15, 2),
        currency VARCHAR(3) DEFAULT 'KES',
        budget_min DECIMAL(15, 2),
        budget_max DECIMAL(15, 2),
        budget_estimate DECIMAL(15, 2),
        
        announcement_date TIMESTAMP,
        deadline TIMESTAMP NOT NULL,
        days_until_deadline INT,
        expires_at TIMESTAMP,
        
        required_services TEXT[],
        url TEXT NOT NULL,
        document_url TEXT,
        
        scraped_at TIMESTAMP DEFAULT NOW(),
        last_updated TIMESTAMP DEFAULT NOW(),
        status VARCHAR(50) DEFAULT 'open',
        
        hash VARCHAR(64),
        created_at TIMESTAMP DEFAULT NOW(),
        
        UNIQUE(source, source_id)
      );
      
      CREATE INDEX idx_tender_deadline ON tenders(deadline);
      CREATE INDEX idx_tender_status ON tenders(status);
      CREATE INDEX idx_tender_source ON tenders(source);
      CREATE INDEX idx_tender_organization ON tenders(organization);
      CREATE INDEX idx_tender_hash ON tenders(hash);
      CREATE INDEX idx_tender_created ON tenders(created_at);
    `);
    
    console.log('✅ Tenders table created');
    
    // Create users table
    await dbClient.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255),
        company_name VARCHAR(255),
        services TEXT[],
        location VARCHAR(255),
        min_contract_value DECIMAL(15, 2),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
      
      CREATE INDEX idx_user_email ON users(email);
    `);
    
    console.log('✅ Users table created');
    
    // Create bids table
    await dbClient.query(`
      CREATE TABLE IF NOT EXISTS bids (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id),
        tender_id VARCHAR(50) NOT NULL REFERENCES tenders(id),
        
        status VARCHAR(50) DEFAULT 'draft',
        submitted_at TIMESTAMP,
        won_at TIMESTAMP,
        lost_at TIMESTAMP,
        
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
      
      CREATE INDEX idx_bid_user ON bids(user_id);
      CREATE INDEX idx_bid_tender ON bids(tender_id);
      CREATE INDEX idx_bid_status ON bids(status);
    `);
    
    console.log('✅ Bids table created');
    
    // Create alerts table
    await dbClient.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id),
        tender_id VARCHAR(50) NOT NULL REFERENCES tenders(id),
        
        alerted_at TIMESTAMP DEFAULT NOW(),
        read_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      );
      
      CREATE INDEX idx_alert_user ON alerts(user_id);
      CREATE INDEX idx_alert_tender ON alerts(tender_id);
    `);
    
    console.log('✅ Alerts table created');
    
    // Create scraper logs table
    await dbClient.query(`
      CREATE TABLE IF NOT EXISTS scraper_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        scraper_name VARCHAR(255),
        status VARCHAR(50),
        tenders_found INT DEFAULT 0,
        tenders_stored INT DEFAULT 0,
        error_message TEXT,
        started_at TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW()
      );
      
      CREATE INDEX idx_log_scraper ON scraper_logs(scraper_name);
      CREATE INDEX idx_log_status ON scraper_logs(status);
      CREATE INDEX idx_log_completed ON scraper_logs(completed_at);
    `);
    
    console.log('✅ Scraper_logs table created');
    
    await dbClient.end();
    console.log('\n✅ Database setup complete!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
}

setupDatabase();
