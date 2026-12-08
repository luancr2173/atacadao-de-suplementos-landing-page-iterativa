import asyncio, os
from playwright.async_api import async_playwright
PROXY=os.environ.get('HTTPS_PROXY')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    cdp=await ctx.new_cdp_session(pg)
    async def swipe(x,y0,y1,steps=12,dt=12,x1=None):
      x1=x if x1 is None else x1
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y0}]})
      for i in range(1,steps+1):
        await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(x1-x)*i/steps,'y':y0+(y1-y0)*i/steps}]}); await pg.wait_for_timeout(dt)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    tops=lambda: pg.evaluate("[...document.querySelectorAll('.section')].map(s=>Math.round(s.getBoundingClientRect().top+scrollY)).join(',')")
    t0=await tops()
    # barra de endereço: só a altura muda
    await pg.set_viewport_size({'width':390,'height':760}); await pg.wait_for_timeout(600)
    t1=await tops(); await pg.set_viewport_size({'width':390,'height':844}); await pg.wait_for_timeout(600)
    print('layout estável com barra de endereço:', t0==t1)
    stops=await pg.evaluate("(()=>{const g=(id,p)=>{const s=document.getElementById(id);const t=s.getBoundingClientRect().top+scrollY;return Math.round(t+p*Math.max(s.offsetHeight-innerHeight,innerHeight*.5))};return [g('hero',0),g('preco',.4),g('preco',.6),g('preco',.82),g('prateleira',.1),g('prateleira',.245),g('prateleira',.385)]})()")
    print('paradas:',stops)
    for i in range(6):
      await swipe(195,600,380)
      await pg.wait_for_timeout(2600)
      y=await pg.evaluate('scrollY'); print('swipe',i+1,'-> scrollY',y, 'numa parada' if any(abs(y-s)<8 for s in stops) else '')
    # dedo encosta no meio do deslize automático: deve parar e obedecer
    await swipe(195,600,400); await pg.wait_for_timeout(450); y1=await pg.evaluate('scrollY')
    await swipe(195,300,700,steps=8)
    await pg.wait_for_timeout(2600); y2=await pg.evaluate('scrollY')
    print('interrompeu e voltou para cima:', y1, '->', y2, 'ok' if y2<y1 else 'PROBLEMA')
    print('erros:',errs)
    await b.close()
asyncio.run(main())
