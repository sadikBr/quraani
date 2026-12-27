import cv2, numpy as np, re; from grade import *; import grade
src = open('/home/claude/quraani/src/features/quran-reader/theme.ts').read()
grade.THEMES.update(EMERALD=dict(bg='#062E25', card='#0D4937', soft='#1B6046', text='#F4F0D6', muted='#B4D1B9', main='#F0C85A', on='#062E25', gold='#F0C85A', dark=True), ROSE=dict(bg='#FFF1F4', card='#FFFFFF', soft='#F7DCE6', text='#512F40', muted='#765263', main='#9C3A65', on='#FFFFFF', gold='#B25A2E', dark=False), COPPER=dict(bg='#1D120E', card='#33211A', soft='#4A3026', text='#F8EADF', muted='#D0B09C', main='#F0A377', on='#1D120E', gold='#E9B872', dark=True))
d = {k: cv2.resize(v, (390, 844), interpolation=cv2.INTER_AREA) for k, v in dict(np.load('out/today.npz')).items()}
cv2.imwrite('/home/claude/masters/craft/shots/themes.png', (np.clip(np.hstack([grade.grade(d, t, vig=(215, 250, 380, .2), halo=.3, boost=[(112, 205, 278, 275, 1.7)]) for t in ('NIGHT', 'SEA', 'SAND', 'EMERALD', 'ROSE', 'COPPER')]), 0, 1) * 255).astype(np.uint8)[..., ::-1])
