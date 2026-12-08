import asyncio, os
from playwright.async_api import async_playwright
PROXY=os.environ.get('HTTPS_PROXY')
async def run(p, w, h, touch):
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,device_scale_factor=3 if touch else 2); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    # registra toda mudança no tamanho interno do canvas (cada uma apaga o desenho)
    await pg.evaluate("""window.__sz=[];const c=document.getElementById('gl');let last=c.width+'x'+c.height;
      (function f(){const s=c.width+'x'+c.height;if(s!==last){window.__sz.push(last+' -> '+s);last=s}requestAnimationFrame(f)})()""")
    end=await pg.evaluate("document.getElementById('time').getBoundingClientRect().top+scrollY")
    for i in range(60):
      await pg.evaluate(f"scrollTo(0,{int(end*i/60)})"); await pg.wait_for_timeout(250)
      if touch and i%6==3: await pg.set_viewport_size({'width':w,'height':h-80})   # barra de endereço some/aparece
      if touch and i%6==5: await pg.set_viewport_size({'width':w,'height':h})
    sz=await pg.evaluate('window.__sz')
    print(('celular' if touch else 'desktop'), f'{w}x{h}: mudanças de tamanho do 3D durante a rolagem =', len(sz), sz[:6], errs)
    await b.close()
async def main():
  async with async_playwright() as p:
    await run(p,390,664,True); await run(p,1440,900,False)
asyncio.run(main())
