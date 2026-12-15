import {test, expect} from '@playwright/test';

test('glyph navigation preserves effects and independent history',async ({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Draw on screen',exact:true}).click();
 const pad=page.locator('.pad');
 await pad.getByRole('button',{name:'Box',exact:true}).click();
 const box=await pad.locator('.drawing').boundingBox();
 if(!box)throw Error('Drawing pad not visible');
 await page.mouse.move(box.x+box.width*.2,box.y+box.height*.3);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width*.45,box.y+box.height*.7);
 await page.mouse.up();
 const strokes=pad.locator('.drawing g[data-index]');
 await expect(strokes).toHaveCount(1);
 await pad.getByRole('button',{name:'Shadow'}).click();
 await expect(strokes.locator('path')).toHaveCount(3);
 await pad.getByRole('button',{name:/Repeat/}).click();
 await expect(strokes).toHaveCount(3);
 await page.keyboard.press('b');
 await expect(strokes).toHaveCount(0);
 await pad.getByRole('button',{name:'Draw A',exact:true}).click();
 await expect(strokes).toHaveCount(3);
 await pad.getByRole('button',{name:/Undo/}).click();
 await expect(strokes).toHaveCount(1);
 await pad.getByRole('button',{name:/Redo/}).click();
 await expect(strokes).toHaveCount(3);
});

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