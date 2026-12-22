import {test, expect} from '@playwright/test';

for (const width of [375,1280]) {
  test('Edit, reset and browse at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    const title = page.frameLocator('iframe').locator('h1');
    await expect(title).toHaveText('Dispatch 80004711');
    await page.getByLabel('Subject').fill('Offer <A> & B');
    await expect(title).toHaveText('Offer <A> & B');
    await page.getByRole('button',{name:'Reset'}).click();
    await expect(title).toHaveText('Dispatch 80004711');
    for (const type of ['PDF','Word','SVG','ZPL','XML','HTML']) {
      await page.getByRole('button',{name:type,exact:true}).click();
      await expect(page.locator('#download')).toHaveText('Download ' + type);
      await expect(page.locator('#paper > *')).toBeVisible();
      expect(await page.locator('body').evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(width);
    }
  });
}

test('Run the edited ABAP data and check the actual downloads',async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'XML',exact:true}).click();
  await page.locator('textarea').fill("DATA(seller) = `Seller AB`.\nDATA(buyer) = `Buyer AB`.");
  await page.getByText('Run sample').click();
  await expect(page.locator('#paper')).toContainText('Buyer AB');
  for(const type of ['Word','PDF','ZPL','SVG','XML']) {
    await page.getByRole('button',{name:type,exact:true}).click();
    const download = page.waitForEvent('download');
    await page.getByText('Download '+type,{exact:true}).click();
    const file = await download;
    expect(await file.failure()).toBeNull();
    if(type==='Word') await expect(page.locator('.word')).toContainText('Buyer AB');
  }
});
