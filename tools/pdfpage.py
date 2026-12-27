import sys,pypdfium2 as p
d=p.PdfDocument(f'raw/handbook/{sys.argv[1]}.pdf')
for n in sys.argv[2:]: d[int(n)-1].render(scale=1.6).to_pil().save(f'shots/{sys.argv[1]}_{n}.png')
