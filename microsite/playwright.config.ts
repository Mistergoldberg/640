import {defineConfig} from '@playwright/test';
import path from 'node:path';
const localQA = process.env.PIXOR_QA_URL;
if (localQA && localQA !== 'http://127.0.0.1:18084') throw Error('Only the registered local QA URL is accepted');
export default defineConfig({
  testDir: './tests', testMatch:'**/*.pw.ts', outputDir:path.resolve('test-results-microsite'), timeout:30_000, workers:1, forbidOnly:true,
  reporter:[['line'], [path.resolve('scripts/playwright-acceptance-reporter.mjs'), {profile:'public-microsite'}]],
  use:{baseURL:localQA || 'http://127.0.0.1:4175', channel:'chrome', viewport:{width:1440,height:900}, trace:'retain-on-failure'},
  projects:[{name:'desktop'}, {name:'mobile', use:{viewport:{width:390,height:844}, isMobile:true, hasTouch:true}}],
  webServer:localQA ? undefined : {command:'npm run build:microsite && node scripts/serve-microsite-test.mjs', cwd:path.resolve('.'), url:'http://127.0.0.1:4175/build-identity.json', reuseExistingServer:false, timeout:120_000}
});
