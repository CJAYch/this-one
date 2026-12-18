// Netlify Function: netlify/functions/gemini.js
// Keeps your GEMINI_API_KEY hidden on the server so it is never exposed in index.html.
// Set GEMINI_API_KEY in Netlify: Site configuration -> Environment variables.

const ALLOWED_MODELS = new Set([
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-pro',
  'gemini-3.1-flash-lite-image',
  'gemini-nano-banana-2.1'
]);

exports.handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();

  // Lightweight health check used by QuestWeaver on startup
  if (event.httpMethod === 'GET') {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ ok: true, configured: Boolean(apiKey) })
    };
  }

  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: { message: 'Method not allowed' } })
    };
  }

  if (!apiKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: { message: 'GEMINI_API_KEY is not set in Netlify environment variables.' }
      })
    };
  }

  try {
    const { model, body } = JSON.parse(event.body || '{}');
    const modelId = ALLOWED_MODELS.has(model) ? model : 'gemini-3.5-flash-lite';

    const resp = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' + modelId + ':generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(body || {})
      }
    );

    const text = await resp.text();
    return { statusCode: resp.status, headers, body: text };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: { message: err.message || 'Proxy request failed' } })
    };
  }
};
