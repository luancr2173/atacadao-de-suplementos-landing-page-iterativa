import asyncio, os, sys, json
from playwright.async_api import async_playwright
from PIL import Image
PROXY=os.environ.get('HTTPS_PROXY'); W,H=int(sys.argv[1]),int(sys.argv[2]); tag=sys.argv[3]
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':W,'height':H},is_mobile=True,has_touch=True,device_scale_factor=1); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5500)
    print('TOUCH detectado:', await pg.evaluate("matchMedia('(hover: none) and (pointer: coarse)').matches"))
    cdp=await ctx.new_cdp_session(pg)
    async def drag(dy,steps,dt,x=195,y0=None):
      y0=y0 or (H*.7 if dy<0 else H*.3)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
      for i in range(1,steps+1):
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y0+dy*i/steps}]}); await pg.wait_for_timeout(dt)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    stops=await pg.evaluate("""(()=>{const g=(id,p)=>{const s=document.getElementById(id);const t=s.getBoundingClientRect().top+scrollY;return Math.round(t+(id==='time'?0:p*Math.max(s.offsetHeight-innerHeight,innerHeight*.5)))};
      return null})()""")
    # paradas reais: as que o próprio site usa
    await pg.evaluate("window.__ys=[];(function f(){window.__ys.push(scrollY);requestAnimationFrame(f)})()")
    visited=[0]; names=[]; jumps=0; back=0
    for i in range(40):
      await pg.evaluate("window.__ys=[]")
      await drag(-110, 14, 45)            # dedo devagar: 110 px em ~0,6 s
      await pg.wait_for_timeout(1700)
      ys=await pg.evaluate("window.__ys"); y=round(ys[-1])
      d=[ys[k+1]-ys[k] for k in range(len(ys)-1)]
      back+=sum(1 for v in d if v< -1)    # voltas para trás durante a deslizada
      jumps=max(jumps, max(d) if d else 0)
      sec=await pg.evaluate(f"(()=>{{let c='';for(const s of document.querySelectorAll('.section'))if({y}+2>=s.getBoundingClientRect().top+scrollY)c=s.id;return c}})()")
      visited.append(y); names.append(sec)
      n=f'/tmp/s/slow_{tag}_{i:02d}.jpg'; await pg.screenshot(path=n,type='jpeg',quality=60)
      if sec in ('time','lojas','contato'): break
    steps=[visited[k+1]-visited[k] for k in range(len(visited)-1)]
    print('cenas visitadas:', names)
    print('avanço por deslizada (px):', steps)
    print('maior salto entre dois quadros (px):', round(jumps), '| quadros andando para trás:', back)
    print('erros:', errs)
    fs=[f'/tmp/s/slow_{tag}_{i:02d}.jpg' for i in range(len(names))]
    cols=8; rows=(len(fs)+cols-1)//cols; tw=195; th=round(H*tw/W)
    sh=Image.new('RGB',(cols*(tw+6),rows*(th+6)),'white')
    for k,f in enumerate(fs): sh.paste(Image.open(f).resize((tw,th)),((k%cols)*(tw+6),(k//cols)*(th+6)))
    sh.save(f'/tmp/s/slow_{tag}.jpg',quality=75)
    await b.close()
asyncio.run(main())
