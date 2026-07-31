import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { mkdir, rm } from 'node:fs/promises';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = resolve(HERE, '.auth-profile');
const OUT = process.env.TOUR_OUT || '/private/tmp/claude-501/-Users-ariel-magno-Documents-Projects-BayaniHire-main/35ad80aa-7eb7-4632-aae8-086a20ab9772/scratchpad/tour-raw';
const BASE = 'http://localhost:3000';

const DEVICE = {
  viewport: { width: 412, height: 915 }, deviceScaleFactor: 3.5, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
};
const WORKER = [ ['home','/'], ['swipe','/swipe'], ['availability','/settings/availability'], ['messages','/messages'], ['earnings','/earnings'], ['profile','/profile'] ];
const CLIENT = [ ['home','/'], ['post-job','/jobs/new'], ['swipe','/swipe'], ['my-jobs','/jobs'], ['messages','/messages'], ['profile','/profile'] ];

async function settle(page, ms=1400){ try{ await page.waitForLoadState('networkidle',{timeout:8000}); }catch{} await page.waitForTimeout(ms); }
async function killTour(page){
  for(let i=0;i<6;i++){
    let acted=false;
    for(const label of ["Don't show again","Skip tour","Got it","Maybe later","Finish"]){
      const btn=page.getByRole('button',{name:label,exact:false}).first();
      if(await btn.isVisible({timeout:250}).catch(()=>false)){ await btn.click({timeout:1500,force:true}).catch(()=>{}); acted=true; await page.waitForTimeout(450);}
    }
    await page.keyboard.press('Escape').catch(()=>{});
    if(!acted) break;
    await page.waitForTimeout(300);
  }
}
async function currentRole(page){
  await page.goto(`${BASE}/profile`,{waitUntil:'domcontentloaded'}); await settle(page); await killTour(page);
  const t=page.getByRole('tab',{name:/client/i}).first();
  const sel=await t.getAttribute('aria-selected').catch(()=>null);
  return sel==='true'?'client':'worker';
}
async function switchRole(page,target){
  if(await currentRole(page)===target) return;
  console.log('switching ->',target);
  await page.getByRole('tab',{name: target==='client'?/client/i:/worker/i}).first().click();
  await page.waitForTimeout(2800); await killTour(page);
}

const ctx = await chromium.launchPersistentContext(PROFILE_DIR, { headless:true, ...DEVICE, args:['--hide-scrollbars'] });
const page = ctx.pages()[0] ?? await ctx.newPage();
await rm(OUT,{recursive:true,force:true}); await mkdir(OUT,{recursive:true});
await page.goto(BASE,{waitUntil:'domcontentloaded'}); await settle(page,1600); await killTour(page);

for(const [role,screens] of [['worker',WORKER],['client',CLIENT]]){
  console.log('POV',role); await switchRole(page,role);
  for(const [name,path] of screens){
    await page.goto(`${BASE}${path}`,{waitUntil:'domcontentloaded'});
    await settle(page, name==='swipe'?1800:1300);
    await killTour(page); await page.waitForTimeout(500); await killTour(page);
    await page.screenshot({ path:`${OUT}/${role}-${name}.png` });
    console.log('  shot',`${role}-${name}`);
  }
}
await ctx.close(); console.log('DONE');
