import asyncio, os
from playwright.async_api import async_playwright
PROXY=os.environ.get('HTTPS_PROXY')
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors']
async def mobile(p):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS,proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    cdp=await ctx.new_cdp_session(pg)
    async def swipe(x0,y0,x1,y1,steps=14,dt=14):
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
      for i in range(1,steps+1):
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/steps,'y':y0+(y1-y0)*i/steps}]}); await pg.wait_for_timeout(dt)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    y=await pg.evaluate("(()=>{const s=document.getElementById('categorias');return Math.round(s.getBoundingClientRect().top+scrollY+.08*(s.offsetHeight-innerHeight))})()")
    await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(2500)
    st=lambda: pg.evaluate("[Math.round(scrollY), Math.round(gsap.getProperty('#ct-track','x')), [...document.querySelectorAll('#ct-track .ct')].map(c=>Math.round(c.getBoundingClientRect().left))]")
    print('início', await st())
    for i in range(3):
      await swipe(300,600,90,612); await pg.wait_for_timeout(1800); print('arrasta p/ esquerda', i+1, await st())
      await pg.screenshot(path=f'/tmp/s/ct{i}.png')
    await swipe(80,600,300,595); await pg.wait_for_timeout(1800); print('arrasta p/ direita', await st())
    await swipe(195,650,195,350); await pg.wait_for_timeout(2200); print('rolagem vertical em cima da faixa', await st())
    print('erros', errs); await b.close()
async def desktop(p):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS,proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    pg=await b.new_page(viewport={'width':1440,'height':900}); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    y=await pg.evaluate("(()=>{const s=document.getElementById('categorias');return Math.round(s.getBoundingClientRect().top+scrollY+.2*(s.offsetHeight-innerHeight))})()")
    await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(2500)
    x0=await pg.evaluate("gsap.getProperty('#ct-track','x')"); url0=pg.url
    await pg.mouse.move(900,620); await pg.mouse.down()
    for i in range(1,15): await pg.mouse.move(900-30*i,622); await pg.wait_for_timeout(15)
    await pg.mouse.up(); await pg.wait_for_timeout(1800)
    x1=await pg.evaluate("gsap.getProperty('#ct-track','x')")
    print('desktop arrastar com mouse: x', round(x0),'->',round(x1), '| clique não disparou link:', pg.url==url0, errs)
    await b.close()
async def main():
  async with async_playwright() as p:
    await mobile(p); await desktop(p)
asyncio.run(main())
