import asyncio, os
from playwright.async_api import async_playwright
from PIL import Image
PROXY=os.environ.get('HTTPS_PROXY')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    # simula o Safari: nenhum "click" chega fora de links/botões
    await pg.add_init_script("addEventListener('click',e=>{if(!e.target.closest('a,button,input,label'))e.stopImmediatePropagation()},true)")
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    cdp=await ctx.new_cdp_session(pg)
    async def tap(x,y):
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]}); await pg.wait_for_timeout(80)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    async def at(sec,f):
      y=await pg.evaluate(f"(()=>{{const s=document.getElementById('{sec}');return Math.round(s.getBoundingClientRect().top+scrollY+{f}*Math.max(s.offsetHeight-innerHeight,innerHeight*.5))}})()")
      await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(2500)
    names=[]
    for sec,f,ty in [('hero',0,250),('preco',.6,250),('objetivo',.5,200)]:
      await at(sec,f); y0=await pg.evaluate('scrollY')
      await tap(195,ty); await pg.wait_for_timeout(1600); n=f'/tmp/s/t_{sec}_a.png'; await pg.screenshot(path=n,clip={'x':40,'y':60,'width':310,'height':330}); names.append(n)
      await tap(195,ty+30); await pg.wait_for_timeout(1600); n=f'/tmp/s/t_{sec}_b.png'; await pg.screenshot(path=n,clip={'x':40,'y':60,'width':310,'height':330}); names.append(n)
      print(sec,'scrollY antes/depois dos toques:',y0, await pg.evaluate('scrollY'))
    print('erros',errs); await b.close()
    ims=[Image.open(n) for n in names]; sh=Image.new('RGB',(320*len(ims),330),'white')
    for i,im in enumerate(ims): sh.paste(im,(i*320,0))
    sh.save('/tmp/s/tapios.jpg',quality=80)
asyncio.run(main())
