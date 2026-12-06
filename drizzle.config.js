import dotenv from 'dotenv';
import { defineConfig } from 'drizzle-kit';
import { withWebsiteDatabase } from './lib/database-url.js';

dotenv.config({ path: '.env.local' });
dotenv.config();

export default defineConfig({
  dialect: 'postgresql',
  schema: './lib/schema.js',
  out: './drizzle',
  dbCredentials: {
    // Always the website's own database, never the app's (see lib/database-url.js).
    url: withWebsiteDatabase(process.env.DATABASE_URL_UNPOOLED),
  },
});
