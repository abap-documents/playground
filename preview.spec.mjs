import {test, expect} from '@playwright/test';

for (const width of [375,1280]) {
  test('Edit, reset and browse at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    const title = page.frameLocator('iframe').locator('h1');
    await expect(title).toHaveText('Dispatch 80004711');
    await page.getByLabel('Subject').fill('Offer <A> & B');
    await expect(title).toHaveText('Offer <A> & B');
    await page.getByText('Reset').click();
    await expect(title).toHaveText('Dispatch 80004711');
    for (const type of ['PDF','Word','SVG','ZPL','XML','HTML']) {
      await page.getByRole('button',{name:type,exact:true}).click();
      await expect(page.locator('#download')).toHaveText('Download ' + type);
      await expect(page.locator('#paper > *')).toBeVisible();
      expect(await page.locator('body').evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}
