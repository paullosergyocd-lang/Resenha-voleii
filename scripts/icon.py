from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
import os
os.makedirs("assets",exist_ok=True)
N=1024
def gradient(size,stops):
    w,h=size; im=Image.new("RGB",size); d=ImageDraw.Draw(im)
    for y in range(h):
        p=y/max(1,h-1)
        for (a,c),(b,e) in zip(stops,stops[1:]):
            if a<=p<=b:
                t=(p-a)/(b-a); rgb=tuple(round(x+(z-x)*t) for x,z in zip(c,e));break
        else: rgb=stops[-1][1]
        d.line((0,y,w,y),fill=rgb)
    return im
silver=[(0,(61,82,92)),(.19,(233,249,251)),(.37,(154,191,199)),(.5,(245,255,255)),(.65,(80,119,130)),(1,(202,232,235))]
turq=[(0,(16,75,87)),(.22,(153,255,247)),(.44,(24,185,181)),(.52,(8,92,105)),(.75,(12,152,158)),(1,(106,237,228))]
gold=[(0,(111,43,13)),(.23,(255,226,165)),(.42,(255,155,49)),(.55,(155,64,13)),(.8,(244,128,22)),(1,(255,199,107))]
fontpath="/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf"
def text_layer(size,word,font_size,stops,pos):
    mask=Image.new("L",size); d=ImageDraw.Draw(mask); f=ImageFont.truetype(fontpath,font_size)
    d.text(pos,word,font=f,fill=255,anchor="mm")
    result=gradient(size,stops).convert("RGBA"); result.putalpha(mask);return result
def ball():
    size=(N,N); mask=Image.new("L",size); d=ImageDraw.Draw(mask);d.ellipse((278,278,746,746),fill=255)
    im=gradient(size,[(0,(15,75,91)),(.28,(160,247,236)),(.45,(18,156,163)),(.6,(4,67,83)),(.74,(31,181,172)),(1,(8,36,48))]).convert("RGBA");im.putalpha(mask)
    m=Image.new("L",size); q=ImageDraw.Draw(m)
    q.polygon([(325,345),(470,285),(568,330),(616,435),(551,490),(440,426)],fill=255)
    q.polygon([(574,523),(727,454),(750,558),(685,679),(554,740),(499,660)],fill=255)
    m=ImageChops.multiply(mask,m)
    copper=gradient(size,gold).convert("RGBA");copper.putalpha(m);im=Image.alpha_composite(im,copper)
    q=ImageDraw.Draw(im)
    for bounds,start,end in [((260,286,661,699),220,355),((370,216,755,624),58,233),((294,455,762,818),186,326)]:
        q.arc(bounds,start,end,fill=(5,36,46,255),width=20)
    im.putalpha(mask)
    glow=Image.new("L",size);ImageDraw.Draw(glow).ellipse((329,302,583,440),fill=105);glow=ImageChops.multiply(glow.filter(ImageFilter.GaussianBlur(38)),mask)
    gl=Image.new("RGBA",size,(224,255,250,0));gl.putalpha(glow);return Image.alpha_composite(im,gl)
mark=ball()
mark.save("assets/resenha-adaptive.png")
bg=gradient((N,N),[(0,(4,13,24)),(.45,(11,38,47)),(1,(3,14,23))]).convert("RGBA")
bg=Image.alpha_composite(bg,mark)
bg.convert("RGB").save("assets/resenha-icon.png")
word=Image.new("RGBA",(1000,210));small=mark.crop((270,270,754,754)).resize((174,174),Image.Resampling.LANCZOS);word.alpha_composite(small,(8,18))
word.alpha_composite(text_layer((790,104),"RESENHA",90,silver,(395,51)),(190,2))
word.alpha_composite(text_layer((790,104),"VÔLEI",91,turq,(395,51)),(190,98))
word.save("assets/resenha-wordmark.png")
