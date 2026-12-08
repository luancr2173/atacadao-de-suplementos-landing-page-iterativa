import asyncio, os, sys, io
from PIL import Image
from playwright.async_api import async_playwright
PROXY=os.environ.get('HTTPS_PROXY')
w,h=int(sys.argv[1]),int(sys.argv[2]); mob=w<820
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--ignore-certificate-errors'],proxy={'server':PROXY,'bypass':'localhost,127.0.0.1'})
    ctx=await b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob); pg=await ctx.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto('http://localhost:8765/index.html',wait_until='networkidle'); await pg.wait_for_timeout(5000)
    end=await pg.evaluate("document.getElementById('time').getBoundingClientRect().top+scrollY")
    y=0; bad=[]; n=0
    while y<=end:
      await pg.evaluate(f'scrollTo(0,{int(y)})'); await pg.wait_for_timeout(1000)
      im=Image.open(io.BytesIO(await pg.screenshot())).convert('RGB')
      im=im.crop((0,int(h*.1),w-90,h)).resize((200,200))   # sem cabeçalho e botão flutuante
      px=list(im.getdata()); frac=sum(1 for r,g,bb in px if max(r,g,bb)>150)/len(px)
      sec=await pg.evaluate(f"(()=>{{let c='';for(const s of document.querySelectorAll('.section'))if({int(y)}+innerHeight*.5>=s.getBoundingClientRect().top+scrollY)c=s.id;return c}})()")
      if frac<.02: bad.append((round(y/h,2),sec,round(frac*100,2))); im.save(f'/tmp/s/vazio_{w}_{n}.png')
      n+=1; y+=h*.5
    print(w,'paradas:',n,'vazias:',bad,errs)
    await b.close()
asyncio.run(main())
