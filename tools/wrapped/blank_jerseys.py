"""Remove the baked-in school name / name / number from the sample jersey art so the page prints the player's own text on it.
Reads tools/wrapped/jersey-src/*.webp, writes wrapped/img/jersey-front.webp and jersey-back.webp (needs opencv-python-headless + Pillow)."""
import os
import cv2
import numpy as np
from PIL import Image
R = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(R, '..', '..', 'wrapped', 'img')
X0, Y0, X1, Y1 = 440, 380, 1090, 980  # text region on both faces
for f in ('front', 'back'):
    im = np.array(Image.open(os.path.join(R, 'jersey-src', 'jersey-%s.webp' % f)).convert('RGBA'))
    rgb = im[:, :, :3].copy()
    sub = rgb[Y0:Y1, X0:X1].astype(int)
    m = np.zeros(rgb.shape[:2], np.uint8)
    # lettering = anything that is not the maroon cloth (light fill, white keyline, dark shadow edge)
    m[Y0:Y1, X0:X1] = ((sub[:, :, 1] > 58) | (sub.sum(axis=2) < 95)).astype(np.uint8) * 255
    m = cv2.dilate(m, np.ones((15, 15), np.uint8))
    out = cv2.inpaint(rgb, m, 9, cv2.INPAINT_TELEA)
    im[:, :, :3] = out
    Image.fromarray(im).save(os.path.join(OUT, 'jersey-%s.webp' % f), quality=92, method=6)
