import {defineConfig, devices} from '@playwright/test'
import base from './playwright.config'

// A second engine gate for shared controls, contrast and content transitions and
// the motion lab. This is native Linux WebKit, not an actual Safari device.
export default defineConfig({
  ...base,
  testMatch: ['**/motion-content.spec.ts', '**/motion-controls.spec.ts', '**/motion-lab.spec.ts', '**/segmented-control.spec.ts', '**/motion-microinteractions.spec.ts', '**/motion-spatial.spec.ts'],
  outputDir: 'test-results/motion-webkit',
  reporter: [['list'], ['html', {open:'never', outputFolder:'playwright-report/motion-webkit'}]],
  use: {...base.use, launchOptions: undefined},
  projects: [
    {name:'desktop',use:{...devices['Desktop Safari'], viewport:{width:1440,height:900}}},
    {name:'mobile',use:{...devices['iPhone 13']}},
  ],
})
