import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { handleApiRequest } = require('../api-handler.js');

async function handle(request) {
  try {
    const urlObj = new URL(request.url);
    const readBody = async () => {
      const text = await request.text();
      return text ? JSON.parse(text) : {};
    };
    const result = await handleApiRequest({
      method: request.method,
      urlObj,
      readBody,
      port: 443
    });
    return Response.json(result.body, {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    console.error('Vercel API Error:', err);
    return Response.json(
      { error: err.message || 'Terjadi kesalahan pada server online' },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  return handle(request);
}

export async function POST(request) {
  return handle(request);
}

export async function PUT(request) {
  return handle(request);
}

export async function DELETE(request) {
  return handle(request);
}
