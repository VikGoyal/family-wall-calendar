import sys
from PIL import Image, ImageSequence
im = Image.open(sys.argv[1]); fr = [f.copy().convert('RGB') for f in ImageSequence.Iterator(im)]
n = int(sys.argv[3]) if len(sys.argv) > 3 else 12
pick = [fr[round(i * (len(fr) - 1) / (n - 1))] for i in range(n)]
w, h = 500, round(500 * pick[0].height / pick[0].width)
cols = 3; rows = (n + cols - 1) // cols
S = Image.new('RGB', (w * cols, h * rows), 'white')
for i, f in enumerate(pick): S.paste(f.resize((w, h)), ((i % cols) * w, (i // cols) * h))
S.save(sys.argv[2]); print(len(fr), 'frames')
