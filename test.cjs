// Run with Node 20+ and Playwright. No local server, real photos or network needed.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
const { readFile } = require('node:fs/promises');

async function main() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
  try {
    const page = await browser.newPage({ locale:'zh-CN', viewport:{ width:1366, height:900 } });
    page.setDefaultTimeout(12000);
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url())});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(join(__dirname,'index.html')).href);
    const el=s=>page.locator(s);
    const click=s=>el(s).click();
    const wait=s=>el(s).waitFor({state:'visible'});
    const download=async selector=>{
      const [file]=await Promise.all([page.waitForEvent('download'),click(selector)]);
      return file;
    };
    const result=async selector=>{
      const file=await download(selector);
      const buffer=await readFile(await file.path());
      const meta=await page.evaluate(async data=>{
        const img=await createImageBitmap(new Blob([data]));
        const c=document.createElement('canvas'),ctx=c.getContext('2d');
        ctx.drawImage(img,0,0);
        return [img.width,img.height,...ctx.getImageData(0,0,1,1).data];
      },new Uint8Array(buffer));
      return {buffer,meta,name:file.suggestedFilename()};
    };
    const snap=async name=>{
      if(process.env.SHOTS) await page.screenshot({path:join(process.env.SHOTS,name+'.png'),fullPage:true,animations:'disabled'});
    };
    const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await snap('home');
    assert.ok(await el('#start').isDisabled());
    await click('#demo');
    await wait('.save:enabled');
    console.log('Demo:',await el('.info').innerText());
    await snap('demo');
    let jpeg=await result('.save');
    assert.ok(jpeg.buffer.length<=200000);
    assert.equal(jpeg.buffer.readUInt16BE(),0xffd8);
    assert.equal(jpeg.name,'01-Sunset-fit.jpg');
    await click('.preview');
    await el('#split').press('ArrowLeft');
    assert.equal(await el('#split').inputValue(),'49');
    await snap('compare');
    await page.keyboard.press('Escape');
    await el('#limit').fill('0');
    assert.ok(await el('#start').isDisabled());
    assert.equal(await el('.save').count(),0);
    await el('#limit').fill('1');
    await el('#edge').selectOption('-1');
    await click('#start');
    await wait('.info .warn');
    assert.equal(await el('.save').count(),0);
    await el('#edge').selectOption('0');
    await click('#start');
    await wait('.save:enabled');
    const tiny=await result('.save');
    assert.ok(tiny.buffer.length<=1000);
    await wait('.info small');
    console.log('1 KB:',tiny.buffer.length,'bytes',tiny.meta.slice(0,2));
    await click('#clear');
    await click('#reset');
    const png=await page.evaluate(()=>{
      const c=document.createElement('canvas');
      c.width=1000;c.height=500;
      const ctx=c.getContext('2d');
      ctx.fillStyle='#ff4040';ctx.fillRect(200,0,600,500);
      return c.toDataURL().split(',')[1];
    });
    const file={name:'示例.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')};
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),click('#browse')]);
    await picker.setFiles([file,file,{...file,name:'bad.png',buffer:Buffer.from('not an image')}]);
    await wait('.info .warn');
    assert.equal(await el('img.thumb[src]').count(),2);
    await el('#edge').selectOption('800');
    await click('#start');
    await wait('#zip:enabled');
    assert.equal(await el('.save').count(),2);
    assert.equal(await el('.info .warn').count(),1);
    await snap('batch');
    jpeg=await result('li:first-child .save');
    assert.deepEqual(jpeg.meta,[800,400,255,255,255,255]);
    await click('#format button[data-format=webp]');
    await click('#start');
    await wait('#zip:enabled');
    let webp=await result('li:first-child .save');
    assert.equal(webp.buffer.toString('ascii',8,12),'WEBP');
    assert.equal(webp.meta[5],0);
    const zipFile=await download('#zip');
    const zip=await readFile(await zipFile.path());
    assert.equal(zip.readUInt32LE(0),0x04034b50);
    assert.equal(zip.readUInt16LE(zip.length-12),2);
    assert.ok(zip.includes(Buffer.from('02-示例-fit.webp')));
    if(process.env.SHOTS) await zipFile.saveAs(join(process.env.SHOTS,'batch.zip'));
    console.log('Batch: two duplicate names, one rejected file, WebP alpha, ZIP');
    await click('li:last-child .remove');
    await click('li:last-child .remove');
    await el('#edge').selectOption('-2');
    await el('#width').fill('4001');
    assert.ok(await el('#start').isDisabled());
    await el('#width').fill('295');
    await click('#start');
    await wait('.save:enabled');
    webp=await result('.save');
    assert.deepEqual(webp.meta.slice(0,2),[295,413]);
    assert.equal(webp.meta[5],0);
    await el('#mode').selectOption('crop');
    await click('#start');
    await wait('.save:enabled');
    webp=await result('.save');
    assert.deepEqual(webp.meta.slice(0,2),[295,413]);
    assert.equal(webp.meta[5],255);
    await click('.preview');
    await snap('exact');
    await page.keyboard.press('Escape');
    await click('#reset');
    await click('#lang');
    await click('#theme');
    assert.equal(await el('#start').innerText(),'Compress');
    for(const width of [320,390,730,768,850,1024]) {
      await page.setViewportSize({width,height:844});
      await noOverflow();
      if(width===390) await snap('mobile');
    }
    await click('#clear');
    await click('#lang');
    await click('#theme');
    await page.setViewportSize({width:390,height:844});
    await snap('phone-home');
    await click('#help');
    await wait('dialog[open]');
    await page.keyboard.press('Escape');
    for(const type of ['drop','paste']) {
      await page.evaluate(({type,png})=>{
        const dt=new DataTransfer();
        dt.items.add(new File([Uint8Array.from(atob(png),c=>c.charCodeAt(0))],'test.png',{type:'image/png'}));
        const event=type==='drop'?new DragEvent(type,{dataTransfer:dt}):new ClipboardEvent(type,{clipboardData:dt});
        document.dispatchEvent(event);
      },{type,png});
    }
    assert.equal(await el('.item').count(),2);
    await click('#start');
    await wait('#zip:enabled');
    await noOverflow();
    await snap('phone-batch');
    assert.deepEqual(errors,[]);
    console.log('PASS: exact dimensions, crop, padding, drag, paste, offline, responsive UI');
  } finally {
    await browser.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});

