import {createRequire} from 'node:module';
const {chromium,webkit}=createRequire(import.meta.url)('playwright');import assert from 'node:assert/strict';import {mkdir} from 'node:fs/promises';await mkdir('screenshots',{recursive:true});
const base=process.env.BASE_URL||'http://127.0.0.1:8080';
for(const engine of process.env.BROWSER==='chromium'?[chromium]:process.env.BROWSER==='webkit'?[webkit]:[chromium,webkit]){
 const mobile=engine===webkit,browser=await engine.launch(engine===chromium&&process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader']}:undefined),page=await browser.newPage({serviceWorkers:'block',viewport:mobile?{width:390,height:844}:{width:1024,height:720},isMobile:mobile,hasTouch:mobile}),errors=[];page.on('pageerror',e=>errors.push(e.message));const qa=(method,...args)=>page.evaluate(({method,args})=>window.__KABANCHIKI_QA__[method](...args),{method,args});
 try{
  await page.goto(base+'/?autotest=1&level=3');await page.waitForFunction(()=>window.__KABANCHIKI_QA__&&window.__KABANCHIKI_TEST__?.auditsComplete!==false,null,{timeout:120000});
  for(const kind of ['gap','u','near']){let r=await qa('v229Setup',kind);assert.equal(r.needed,true);r=await qa('v229Step',25);assert.ok(r.distance<3,JSON.stringify({kind,...r}));assert.equal(r.bad,0,JSON.stringify({kind,...r}));if(kind==='gap'){assert.equal(r.everCompact,true);r=await qa('v229Expand');assert.equal(r.compact,false);assert.ok(r.distance<3)}}
  let r=await qa('v229Door');assert.equal(r.closed,false);assert.ok(r.position[2]>2.4&&r.distance<7,JSON.stringify(r));assert.equal(r.bad,0);
  r=await qa('v229Water');assert.equal(r.hp,r.before);assert.equal(r.escaping,false);assert.ok(r.distance<3,JSON.stringify(r));assert.equal(r.bad,0);
  for(const fps of [30,60]){
   const walk=await qa('v229SteadyWalk',fps);
   assert.ok(walk.stops===0&&walk.backwards===0&&walk.low>3.9&&walk.high<4.5,JSON.stringify(walk));
   console.log('PASS companion steady walk',JSON.stringify(walk));
  }
  for(let level=1;level<=6;level++)for(const [fps,reverse] of [[30,false],[60,true]]){
   const orbit=await qa('v229Orbit',level,fps,reverse,reverse);
   assert.ok(orbit.distance<3.5&&orbit.bad===0&&orbit.minGap>.8&&orbit.longestStall<4.5,JSON.stringify(orbit));
   console.log('PASS companion orbit',JSON.stringify(orbit));
  }
  const combat=await qa('v229CombatRock');assert.ok(combat.friend&&combat.damage>=2&&combat.maxSide>=2&&combat.hitRock===0,JSON.stringify(combat));
  await qa('v229Setup','gap');await qa('v229Step',1.2);const data=(await page.screenshot({path:'screenshots/friend-'+engine.name()+'.jpg',type:'jpeg',quality:45})).toString('base64');for(let i=0;i<data.length;i+=6000)console.log('REVIEW_IMAGE:friend-'+engine.name()+':'+i/6000+':'+data.slice(i,i+6000));
  const groups=await qa('v229Menu');assert.match(groups.at(-1),/Шутки/);assert.equal(await page.locator('[data-cheat="CARAVAN"]').count(),1);assert.deepEqual(errors,[]);console.log('PASS229',engine.name(),'tight gap, U detour, close wall, waiting outside a house, swimming and caravan group at bottom');
 }finally{await browser.close()}
}
