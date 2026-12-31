import {defineConfig, devices} from '@playwright/test'
import base from './playwright.config'

// A second engine gate for shared controls, contrast and content transitions and
// the motion lab plus the shared layout, paper archive, author, notices and 404.
// This is native Linux WebKit, not an actual Safari device.
export default defineConfig({
  ...base,
  testMatch: ['**/content-pagination.spec.ts', '**/motion-content.spec.ts', '**/motion-controls.spec.ts', '**/motion-lab.spec.ts', '**/segmented-control.spec.ts', '**/motion-microinteractions.spec.ts', '**/motion-spatial.spec.ts', '**/routes.spec.ts', '**/paper-card-spacing.spec.ts', '**/author-profile.spec.ts', '**/cookie-banner.spec.ts', '**/floating-panels.spec.ts', '**/not-found.spec.ts', '**/paper-header.spec.ts', '**/about.spec.ts', '**/about-footer-catalog.spec.ts', '**/hero-chips.spec.ts', '**/hero-redesign.spec.ts', '**/infinite-archive.spec.ts', '**/release-swipe.spec.ts', '**/newtone-hero.spec.ts', '**/player-layout.spec.ts', '**/podcast-resume.spec.ts', '**/anchor-heading.spec.ts', '**/pdf-reader.spec.ts', '**/article-images.spec.ts', '**/legacy-article.spec.ts'],
  outputDir: 'test-results/motion-webkit',
  reporter: [['list'], ['html', {open:'never', outputFolder:'playwright-report/motion-webkit'}]],
  use: {...base.use, launchOptions: undefined},
  projects: [
    {name:'desktop',use:{...devices['Desktop Safari'], viewport:{width:1440,height:900}}},
    {name:'mobile',use:{...devices['iPhone 13']}},
  ],
})
