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

test('Show Word line breaks and merged values as in the document',async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Word',exact:true}).click();
  const paragraphs = page.locator('.word > p');
  await expect(paragraphs.first()).toBeVisible();
  // innerText as rendered: toHaveText would treat a line break like a space
  expect(await paragraphs.first().innerText()).toBe('Example AG\nSample Road 2\n20095 Hamburg');
  await expect(page.locator('.word')).toContainText('the following items:');
});

test('Ignore the failure of an outdated request',async ({page})=>{
  let fail;
  const requested = new Promise(resolve => page.route('**/examples.mjs',route => {
    fail = () => route.abort();
    resolve();
  }));
  await page.goto('/');
  await page.getByRole('button',{name:'PDF',exact:true}).click();
  await requested;
  await page.getByRole('button',{name:'HTML',exact:true}).click();
  await expect(page.locator('#status')).toHaveText('Preview');
  const failed = page.waitForEvent('requestfailed');
  await fail();
  await failed;
  await page.evaluate(() => new Promise(resolve => setTimeout(resolve,200)));
  await expect(page.locator('#status')).toHaveText('Preview');
});

test('Say which characters the font of the letter does not have',async ({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'PDF',exact:true}).click();
  await expect(page.locator('#status')).toHaveText('Preview');
  await page.locator('textarea').fill('DATA(seller) = `Müller – Straße €`.\nDATA(buyer) = `Łódź 株`.');
  await page.getByText('Run sample').click();
  await expect(page.locator('#status')).toHaveText('Preview · the font of this sample has no Ł, ź, 株: printed as ?');
  // the other formats write them as they are
  await page.getByRole('button',{name:'XML',exact:true}).click();
  await expect(page.locator('#paper')).toContainText('Łódź 株');
  await expect(page.locator('#status')).toHaveText(/^ABAP checks · \d+ findings?$/);
});
