from PIL import Image, ImageDraw, ImageFont
im=Image.new("RGB",(1024,1024),"#06131E")
d=ImageDraw.Draw(im)
d.rounded_rectangle((60,60,964,964),radius=150,outline="#19D6D0",width=22)
d.ellipse((270,140,754,624),fill="#FF9B2F",outline="#19D6D0",width=20)
d.arc((245,155,680,575),25,220,fill="#06131E",width=30)
d.arc((365,105,790,540),110,300,fill="#06131E",width=30)
d.arc((290,290,730,710),195,350,fill="#06131E",width=30)
font="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
for y,word,size,color in [(735,"RESENHA",110,"#FFFFFF"),(862,"VÔLEI",112,"#19D6D0")]:
 d.text((512,y),word,anchor="mm",font=ImageFont.truetype(font,size),fill=color)
im.save("assets/resenha-icon.png")
