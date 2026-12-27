import fs from "node:fs";
import {mkdir} from "node:fs/promises";
import {spawn,spawnSync} from "node:child_process";
import {setTimeout as delay} from "node:timers/promises";
import {chromium} from "playwright-core";

const port=4322;
const base=`http://127.0.0.1:${port}/mekahoosh/`;
const server=spawn(process.execPath,["scripts/static-preview.mjs"],{stdio:"ignore",env:{...process.env,PORT:String(port)}});
try{
  let ready=false;
  for(let i=0;i<30;i++){
    try{const response=await fetch(base);if(response.ok){ready=true;break;}}catch{}
    await delay(300);
  }
  if(!ready)throw new Error("Static GitHub Pages preview did not start");
  await mkdir("artifacts",{recursive:true});
  const chrome=chromium.executablePath();
  for(const [name,url] of [["home",base],["lab",base+"lab/"]]){
    const out=`artifacts/lighthouse-${name}.json`;
    const result=spawnSync("npx",["--yes","lighthouse",url,"--quiet","--chrome-flags=--headless --no-sandbox","--only-categories=performance,accessibility,best-practices,seo","--output=json",`--output-path=${out}`],{stdio:"inherit",env:{...process.env,CHROME_PATH:chrome}});
    if(result.status!==0)throw new Error(`Lighthouse failed for ${name} (status ${result.status})`);
    const report=JSON.parse(fs.readFileSync(out,"utf8"));
    const scores=Object.fromEntries(Object.entries(report.categories).map(([key,value])=>[key,Math.round(value.score*100)]));
    console.log(`Lighthouse ${name}: ${JSON.stringify(scores)}`);
  }
}finally{server.kill("SIGTERM");}
