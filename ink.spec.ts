import {test, expect} from '@playwright/test';

test('on-screen strokes reach the original tracer and exports',async ({page})=>{
 await page.goto('/');
 await page.locator('.instead button').click();
 const box=await page.locator('.drawing').boundingBox();
 if(!box)throw Error('Drawing pad not visible');
 const point=(x:number,y:number)=>page.mouse.move(box.x+x*box.width,box.y+y*box.height);
 await point(.2,.74);
 await page.mouse.down();
 await point(.5,.22);
 await point(.8,.74);
 await page.mouse.up();
 await expect(page.locator('.pad')).toContainText('1 of 72 drawn');
 await page.locator('.pad .primary').click();
 await expect(page.getByText('1 of 72 glyphs found',{exact:false})).toBeVisible({timeout:30000});
 await page.locator('.stepbtn',{hasText:'Refine'}).click();
 await page.getByRole('button',{name:'Spacing pairs'}).click();
 await expect(page.getByLabel('preview text')).toHaveValue(/^AV AW/);
 await page.locator('.stepbtn',{hasText:'Export'}).click();
 for(const format of ['otf','ttf','woff','woff2']){
  const dl=page.waitForEvent('download');
  await page.getByRole('button',{name:`download .${format}`,exact:true}).click();
  expect((await dl).suggestedFilename()).toMatch(new RegExp('\\.'+format+'$'));
 }
});