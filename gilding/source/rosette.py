"""the marginal rosette by itself, larger: struck blind, and gilded"""
import sys, scene_p; from scene_p import *
def build(gold, spp=28):
    s = Scene(W0=100, H0=100, k=3.2, ss=2); s.skin(s.rect(-60, -60, 160, 160), base=1.); s.rosette_mark(50, 50, 40, 10 if gold else 0, hgt=5.2); s.render('p_ros_' + ('g' if gold else 'b'), spp)
for g in (0, 1): build(g)
