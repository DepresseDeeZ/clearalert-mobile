import 'dotenv/config';
import { createApp } from './app.mjs';
import { MODELS } from './config.mjs';

const PORT = Number(process.env.PORT || 3001);
const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10);
const hasMapsKey = Boolean(process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY.trim().length > 10);

const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `ClearAlert server on http://localhost:${PORT} (text: ${MODELS.text}, tts: ${MODELS.ttsPrimary}, Gemini: ${hasGeminiKey}, Google Maps: ${hasMapsKey})`
  );
});
