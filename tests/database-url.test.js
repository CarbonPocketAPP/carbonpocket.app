import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSslMode, withWebsiteDatabase } from '../lib/database-url.js';

const base = 'postgresql://owner:p%40ss%2Fw0rd@ep-x-pooler.sa-east-1.aws.neon.tech';

test('points the URL at neondb by default, keeping login and options', () => {
  const url = withWebsiteDatabase(`${base}/carbonpocket_app?sslmode=require&channel_binding=require`, undefined);
  assert.equal(url, `${base}/neondb?sslmode=require&channel_binding=require`);
});

test('adds the database when the URL names none', () => {
  assert.equal(withWebsiteDatabase(`${base}?sslmode=require`, undefined), `${base}/neondb?sslmode=require`);
});

test('WEBSITE_DB_NAME-style override wins, unsafe names are ignored', () => {
  assert.equal(withWebsiteDatabase(`${base}/neondb`, 'site_db'), `${base}/site_db`);
  assert.equal(withWebsiteDatabase(`${base}/neondb`, 'bad/name'), `${base}/neondb`);
});

test('leaves empty or unparsable values alone', () => {
  assert.equal(withWebsiteDatabase(undefined, undefined), undefined);
  assert.equal(withWebsiteDatabase('not a url', undefined), 'not a url');
});

test('sslmode=require becomes verify-full', () => {
  assert.equal(normalizeSslMode(`${base}/neondb?sslmode=require`), `${base}/neondb?sslmode=verify-full`);
});
