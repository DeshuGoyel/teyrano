import { expect, test, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
const details={ provider_role:'owner', title:'Synthetic private home', country:'IN', city:'Pune', property_type:'apartment', asking_price:1000000, currency:'INR', description:'Owner supplied property facts', availability:'unknown' };
const draft={id:'intake-one',details,status:'draft',version:1,files:[] as {id:string;purpose:string;size:number}[],rights_asserted_at:null,review_note:null,created_at:'2026-11-19T00:00:00Z',updated_at:'2026-11-19T00:00:00Z'};
async function session(page:Page, admin=false) {
  await page.addInitScript(()=>localStorage.setItem('teyrano_token','synthetic-onboarding-session'));
  await page.route('**/api/v1/**', async route=>{
    const path=new URL(route.request().url()).pathname.replace('/api/v1','');
    let json:unknown=[];
    if(path==='/auth/me') json={id:'u',name:'Provider',email:'provider@example.test',is_admin:admin};
    if(path==='/workspaces') json=[{id:'w',name:'Personal',plan:'free',role:'owner'}];
    await route.fulfill({json});
  });
}

test('provider saves a private draft without asserting permission or creating inventory',async({page})=>{
  await session(page);await page.setViewportSize({width:360,height:800});
  let saved=false;
  await page.route('**/api/v1/owner-intakes**',async route=>{
    if(route.request().method()==='POST') {
      expect(route.request().postDataJSON()).toEqual(details);
      saved=true;await route.fulfill({status:201,json:draft});
    } else await route.fulfill({json:saved?[draft]:[]});
  });
  await page.goto('/app.html#/owner-intake');
  await expect(page.getByRole('heading',{name:'Owner / Agent Onboarding',exact:true})).toBeVisible();
  await expect(page.getByText('No private drafts yet.')).toBeVisible();
  await page.getByLabel('Property title').fill(details.title);
  await page.getByLabel('Country code').fill('IN');await page.getByLabel('City',{exact:true}).fill('Pune');
  await page.getByLabel('Asking price').fill('1000000');await page.getByLabel('Currency code').fill('INR');
  await page.getByLabel('Property facts').fill(details.description);
  await page.getByRole('button',{name:'Save private draft',exact:true}).click();
  await expect(page.getByText('Private draft saved. No listing was published.')).toBeVisible();
  await expect(page.getByRole('button',{name:'Submit for review'})).toBeDisabled();
  await expect(page.getByLabel(/Private property photo/)).toBeDisabled();
  await page.getByLabel(/I own this property/).check();
  await expect(page.getByLabel(/Private property photo/)).toBeEnabled();
  await expect(page.getByRole('button',{name:'Submit for review'})).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  expect((await new AxeBuilder({page}).include('main').analyze()).violations).toEqual([]);
});

test('provider must supply files and explicit rights before review submission',async({page})=>{
  await session(page);
  let item={...draft};
  await page.route('**/api/v1/owner-intakes**',async route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith('/submit')) {
      expect(route.request().postDataJSON()).toEqual({version:3,rights_confirmed:true});
      item={...item,status:'submitted',version:4};await route.fulfill({json:item});return;
    }
    if(path.endsWith('/files')){
      expect(route.request().headers()['content-type']).toContain('multipart/form-data');
      item={...item,version:item.version+1,files:[...item.files,{id:'file-'+item.version,purpose:item.version===1?'photo':'permission',size:20}]};
      await route.fulfill({status:201,json:item});return;
    }
    await route.fulfill({json:[item]});
  });
  await page.goto('/app.html#/owner-intake');
  await page.getByLabel(/I own this property/).check();
  await page.getByLabel(/Private property photo/).setInputFiles({name:'synthetic.jpg',mimeType:'image/jpeg',buffer:Buffer.from('synthetic browser fixture')});
  await expect(page.getByRole('button',{name:/Download private photo/})).toBeVisible();
  await page.getByLabel(/I own this property/).check();
  await page.getByLabel(/Private permission evidence/).setInputFiles({name:'synthetic.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF synthetic browser fixture')});
  await expect(page.getByRole('button',{name:/Download private permission/})).toBeVisible();
  await page.getByLabel(/I own this property/).check();await page.getByRole('button',{name:'Submit for review'}).click();
  await expect(page.getByText('submitted · Pune, IN')).toBeVisible();
  await expect(page.getByRole('button',{name:'Submit for review'})).toHaveCount(0);
});

test('onboarding API failure stays an error and never fabricates an empty queue',async({page})=>{
  await session(page);
  await page.route('**/api/v1/owner-intakes**',route=>route.fulfill({status:503,json:{detail:'Private onboarding temporarily unavailable'}}));
  await page.goto('/app.html#/owner-intake');
  await expect(page.getByRole('alert')).toContainText('Private onboarding temporarily unavailable');
  await expect(page.getByText('No private drafts yet.')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Retry loading'})).toBeVisible();
});

test('admin review keeps publication separate and displays private evidence controls',async({page})=>{
  await session(page,true);let reviewed=false;
  const submitted={...draft,status:'submitted',version:4,files:[{id:'permission-one',purpose:'permission',size:100}]};
  await page.route('**/api/v1/admin/owner-intakes**',async route=>{
    if(route.request().method()==='PATCH') {
      expect(route.request().postDataJSON()).toEqual({version:4,decision:'changes_requested',note:'Need current owner permission'});
      reviewed=true;await route.fulfill({json:{...submitted,status:'changes_requested',version:5}});
    } else await route.fulfill({json:reviewed?[]:[submitted]});
  });
  await page.goto('/app.html#/owner-intake');
  await expect(page.getByText('Review approval does not publish a listing or verify property facts.')).toBeVisible();
  await page.getByLabel('Review reason').fill('Need current owner permission');
  await page.getByRole('button',{name:'changes requested',exact:true}).click();
  await expect(page.getByText('No applications awaiting review.')).toBeVisible();
});

test('notifications show unread state, acknowledge receipt, and handle failures honestly',async({page})=>{
  await session(page);let read=false;let broken=false;
  await page.route('**/api/v1/notifications**',async route=>{
    if(route.request().method()==='PATCH'){read=true;await route.fulfill({json:{}});return;}
    if(broken){await route.fulfill({status:503,json:{detail:'Inbox unavailable'}});return;}
    await route.fulfill({json:{items:[{id:'n',title:'Your onboarding application has a review update',target_tab:'owner-intake',created_at:'2026-11-19T00:00:00Z',read_at:read?'2026-11-19T01:00:00Z':null}],page:1,total:1,unread_count:read?0:1,email_enabled:false}});
  });
  await page.goto('/app.html#/notifications');
  await expect(page.getByText('Unread: 1',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Mark as read'}).click();
  await expect(page.getByText('Unread: 0',{exact:true})).toBeVisible();
  broken=true;await page.getByRole('button',{name:'Refresh notifications'}).click();
  await expect(page.getByRole('alert')).toContainText('Inbox unavailable');
  await expect(page.getByText('Unread: 0',{exact:true})).toHaveCount(0);
});
