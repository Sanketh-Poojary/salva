import { neon } from '@neondatabase/serverless';

export default async function handler(req, res) {
  // Health check when visited directly in browser
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 'ok',
      message: 'Virasat Volunteer API is live and reachable.',
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL)
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    if (!process.env.DATABASE_URL) {
      return res.status(500).json({ error: 'Server misconfiguration: DATABASE_URL is missing in Vercel.' });
    }

    // Parse body safely whether Vercel passes an object or raw string
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { fullName, email, phone, skills } = body;

    if (!fullName || !email || !phone || !skills) {
      return res.status(400).json({ error: 'All fields (Full Name, Email, Phone, Skills) are required.' });
    }

    const sql = neon(process.env.DATABASE_URL);

    // Note: blank_column is omitted so PostgreSQL leaves it NULL
    await sql`
      INSERT INTO volunteers (full_name, email, phone, skills)
      VALUES (${fullName.trim()}, ${email.trim()}, ${phone.trim()}, ${skills.trim()})
    `;

    return res.status(200).json({ message: 'Registration successful!' });
  } catch (error) {
    console.error('Database insertion error:', error);
    return res.status(500).json({
      error: `Database error: ${error.message || 'Failed to save registration.'}`
    });
  }
}
