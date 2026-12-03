export default function handler(_request, response) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  response.setHeader('Cache-Control', 'no-store');

  if (!key) {
    return response.status(503).json({ available: false });
  }

  // This key is for the browser. Google Cloud must restrict it to the site's domain.
  return response.status(200).json({ key });
}
