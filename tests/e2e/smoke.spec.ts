import { test, expect } from '@playwright/test'

test('homepage loads with workstation layout', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.workstation')).toBeVisible()
  await expect(page.locator('.workstation > .frame > main')).toBeVisible()
})

test('posts list shows sample posts', async ({ page }) => {
  await page.goto('/posts')
  await expect(page.getByText('Welcome to the Workstation')).toBeVisible()
})

test('post detail renders MDX', async ({ page }) => {
  await page.goto('/posts/welcome')
  await expect(page.locator('article.post-detail h1').last()).toBeVisible()
})

test('unknown post shows error UI', async ({ page }) => {
  await page.goto('/posts/nope-does-not-exist')
  await expect(page.getByText(/NOT_FOUND|Error|404|nope/i).first()).toBeVisible()
})