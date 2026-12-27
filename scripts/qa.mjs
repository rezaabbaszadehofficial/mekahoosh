import assert from "node:assert/strict";
import fs from "node:fs";
import {mkdir} from "node:fs/promises";
import {spawn} from "node:child_process";
import {setTimeout as delay} from "node:timers/promises";
import {chromium} from "playwright-core";
import AxeBuilder from "@axe-core/playwright";

const port=4321;
const base=`http://127.0.0.1:${port}/mekahoosh/`;
const server=spawn(process.execPath,["scripts/static-preview.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(port)}});
let browser;
try{
  let ready=false;
  for(let i=0;i<30;i++){
    try{const response=await fetch(base);if(response.ok){ready=true;break;}}catch{}
    await delay(300);
  }
  assert.ok(ready,"Static preview did not serve the GitHub Pages base path");
  await mkdir("artifacts",{recursive:true});
  browser=await chromium.launch({headless:true,args:["--no-sandbox"]});
  const desktopContext=await browser.newContext({viewport:{width:1365,height:900}});
  const desktop=await desktopContext.newPage();
  const homeResponse=await desktop.goto(base,{waitUntil:"networkidle"});
  assert.equal(homeResponse?.status(),200);
  assert.ok((await desktop.title()).includes("مکاهوش"));
  assert.equal(await desktop.locator("#menu > a").count(),8,"Seven nav items plus mobile order link");
  assert.equal(await desktop.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,"Desktop horizontal overflow");
  assert.ok(await desktop.locator('a[href="/mekahoosh/category/machine-learning/"]').count()>0,"ML track should link to the ML course hub");
  const homeAxe=await new AxeBuilder({page:desktop}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();

  const routes=["lab/","learn/n8n-rss-telegram/","portfolio/shaft-bearing-prj-002/","services/solidworks/","videos/"];
  const routeResults=[];
  for(const route of routes){
    const response=await desktop.goto(base+route,{waitUntil:"domcontentloaded"});
    routeResults.push({route,status:response?.status()??0});
    assert.equal(response?.status(),200,`Route failed: ${route}`);
  }

  const mobileContext=await browser.newContext({viewport:{width:390,height:844}});
  const mobile=await mobileContext.newPage();
  const labResponse=await mobile.goto(base+"lab/",{waitUntil:"networkidle"});
  assert.equal(labResponse?.status(),200);
  await mobile.locator("#lab").waitFor();
  assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,"Mobile horizontal overflow");
  const toggle=mobile.locator('button[aria-controls="menu"]');
  await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"true");
  await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"false");

  const baseline=await mobile.locator('#dots circle[stroke="white"]').count();
  await mobile.locator("#threshold").evaluate(el=>{el.value="100";el.dispatchEvent(new Event("input",{bubbles:true}));});
  const high=await mobile.locator('#dots circle[stroke="white"]').count();
  assert.equal(high,0,"Threshold 100% should remove all KNN alerts");
  await mobile.locator("#resetlab").click();
  assert.equal(await mobile.locator('#dots circle[stroke="white"]').count(),baseline,"KNN reset must restore baseline");
  const labAxe=await new AxeBuilder({page:mobile}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();

  const gearsContext=await browser.newContext({viewport:{width:390,height:844}});
  const gears=await gearsContext.newPage();
  await gears.goto(base+"learn/gears/",{waitUntil:"networkidle"});
  await gears.locator(".calc input").nth(0).fill("20");
  await gears.locator(".calc input").nth(1).fill("40");
  await gears.locator(".calc input").nth(2).fill("600");
  assert.ok((await gears.locator(".calc output").textContent()).includes("۳۰۰"),"Gear ratio calculator should return 300 rpm");

  const contactContext=await browser.newContext();
  const contact=await contactContext.newPage();
  await contact.goto(base+"contact/",{waitUntil:"networkidle"});
  assert.equal(await contact.locator(".contact-form").count(),0,"Contact form must stay hidden while webhook is empty");

  const report={
    routes:routeResults,
    home:{violations:homeAxe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))},
    lab:{violations:labAxe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.length}))},
    knn:{baselineWarnings:baseline,threshold100Warnings:high},
    viewports:["1365x900","390x844"],
    contactForm:"hidden; webhook empty"
  };
  fs.writeFileSync("artifacts/axe-report.json",JSON.stringify(report,null,2));
  const critical=[...homeAxe.violations,...labAxe.violations].filter(v=>v.impact==="critical");
  assert.equal(critical.length,0,"Critical accessibility violations found");
  console.log(JSON.stringify(report,null,2));
}finally{
  if(browser)await browser.close();
  server.kill("SIGTERM");
}
