const { chromium } = require('playwright');
const fs=require('fs');
(async()=>{
 const b=await chromium.launch();
 const only=process.argv[2];
 const files=fs.readdirSync(__dirname+'/pages').filter(f=>f.endsWith('.html')&&(!only||f.includes(only)));
 fs.mkdirSync(__dirname+'/shots',{recursive:true});
 for (const [w,h,tag,dsf] of [[1440,900,'desktop',1],[390,844,'phone',2]]){
  const ctx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:dsf});
  const p=await ctx.newPage();
  for(const f of files){ await p.goto('file://'+__dirname+'/pages/'+f); await p.waitForLoadState('networkidle'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(300);
   if(tag==='desktop') await p.addStyleTag({content:'.gutter{position:absolute;top:450px}.ai-orb{position:absolute;top:826px;bottom:auto}'});
   await p.screenshot({path:`${__dirname}/shots/${f.replace('.html','')}-${tag}.png`, fullPage: tag==='phone' ? false : true});
   if(tag==='phone') await p.screenshot({path:`${__dirname}/shots/${f.replace('.html','')}-phonefull.png`, fullPage:true}); }
  await ctx.close();
 }
 await b.close();
})();
