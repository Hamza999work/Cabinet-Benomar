const {spawn}=require('child_process');
const fs=require('fs');
const os=require('os');
const path=require('path');
const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
const port=9230, profile=path.join(os.tmpdir(),'benomar-visual-audit-final');
const processChrome=spawn(chrome,[`--headless=new`,'--no-sandbox',`--remote-debugging-port=${port}`,`--user-data-dir=${profile}`,'about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function findPage(){for(let i=0;i<50;i++){try{return(await(await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x=>x.type==='page')}catch{}await sleep(200)}throw Error('Chrome DevTools unavailable')}
async function main(){
  const target=await findPage(),ws=new WebSocket(target.webSocketDebuggerUrl),pending=new Map();let id=0;
  await new Promise(resolve=>ws.onopen=resolve);
  ws.onmessage=event=>{const x=JSON.parse(event.data),p=pending.get(x.id);if(p){pending.delete(x.id);x.error?p.reject(Error(x.error.message)):p.resolve(x.result)}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
  await call('Page.enable');await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:'http://127.0.0.1:8765/fr/'});await sleep(350);
  await call('Runtime.evaluate',{expression:'Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))',awaitPromise:true});
  const desktop=await call('Page.captureScreenshot',{format:'png'});const desktopPath=path.join(os.tmpdir(),'benomar-fr-desktop.png');fs.writeFileSync(desktopPath,Buffer.from(desktop.data,'base64'));
  await call('Runtime.evaluate',{expression:'Promise.all([...document.images].map(i=>{i.loading="eager";return i.decode().catch(()=>{})}))',awaitPromise:true});
  const sectionShots={};for(const section of ['cabinet','avocats','equipe','domaines','contact']){await call('Runtime.evaluate',{expression:`(()=>{document.documentElement.style.scrollBehavior='auto';document.getElementById('${section}').scrollIntoView({block:'start'})})()`});await sleep(220);const shot=await call('Page.captureScreenshot',{format:'png'});const file=path.join(os.tmpdir(),`benomar-fr-${section}.png`);fs.writeFileSync(file,Buffer.from(shot.data,'base64'));sectionShots[section]=file;}
  await call('Runtime.evaluate',{expression:'document.getElementById("contact").scrollIntoView({block:"end"})'});await sleep(250);const contactBottom=await call('Page.captureScreenshot',{format:'png'});const contactBottomPath=path.join(os.tmpdir(),'benomar-fr-contact-form-map.png');fs.writeFileSync(contactBottomPath,Buffer.from(contactBottom.data,'base64'));
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await call('Page.navigate',{url:'http://127.0.0.1:8765/ar/'});await sleep(350);
  await call('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  const focus=await call('Runtime.evaluate',{expression:'({tag:document.activeElement.tagName,href:document.activeElement.getAttribute("href"),outline:getComputedStyle(document.activeElement).outlineStyle})',returnByValue:true});
  await call('Emulation.setEmulatedMedia',{media:'screen',features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  const reduced=await call('Runtime.evaluate',{expression:'({scroll:getComputedStyle(document.documentElement).scrollBehavior,transition:getComputedStyle(document.querySelector(".hero-scroll")).transitionDuration})',returnByValue:true});
  const mobile=await call('Page.captureScreenshot',{format:'png'});const mobilePath=path.join(os.tmpdir(),'benomar-ar-mobile.png');fs.writeFileSync(mobilePath,Buffer.from(mobile.data,'base64'));
  console.log(JSON.stringify({desktopPath,sectionShots,contactBottomPath,mobilePath,keyboard:focus.result.value,reducedMotion:reduced.result.value},null,2));ws.close();processChrome.kill();
}
main().catch(error=>{console.error(error);processChrome.kill();process.exitCode=1});
