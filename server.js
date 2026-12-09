require('dotenv').config();
const express = require('express');
const path = require('path');
const { neon } = require('@neondatabase/serverless');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PIN = '8900';

if (!process.env.DATABASE_URL) {
  console.error('ERROR: DATABASE_URL environment variable is missing.');
  process.exit(1);
}

// Initialize Neon SQL client using DATABASE_URL
const sql = neon(process.env.DATABASE_URL);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Automatically create the table in Neon if it doesn't exist
async function initDB() {
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS volunteers (
        id SERIAL PRIMARY KEY,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        skills TEXT NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    console.log('Connected to Neon PostgreSQL & ensured volunteers table exists.');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
}
initDB();

// POST: Register a new volunteer
app.post('/api/register', async (req, res) => {
  const { fullName, email, phone, skills } = req.body;

  if (!fullName || !email || !phone || !skills) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  try {
    await sql`
      INSERT INTO volunteers (full_name, email, phone, skills)
      VALUES (${fullName.trim()}, ${email.trim()}, ${phone.trim()}, ${skills.trim()});
    `;
    res.status(201).json({ message: 'Volunteer registered successfully.' });
  } catch (err) {
    console.error('Insert error:', err);
    res.status(500).json({ error: 'Failed to save registration to database.' });
  }
});

// POST: Fetch all records for Admin (Protected by PIN 8900)
app.post('/api/admin/records', async (req, res) => {
  const { pin } = req.body;

  if (pin !== ADMIN_PIN) {
    return res.status(401).json({ error: 'Invalid Admin PIN.' });
  }

  try {
    const records = await sql`
      SELECT id, full_name, email, phone, skills, created_at
      FROM volunteers
      ORDER BY created_at DESC;
    `;
    res.json({ records });
  } catch (err) {
    console.error('Fetch error:', err);
    res.status(500).json({ error: 'Failed to retrieve records.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
