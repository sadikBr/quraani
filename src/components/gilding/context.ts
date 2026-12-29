import { createContext, useContext } from 'react';
import { contrastRatio } from '@/features/quran-reader/colors';
import { gild, METALS, shareGilding, type Metal } from '@/features/quran-reader/gilding';
import type { AppDesign, ReaderPalette } from '@/features/quran-reader/theme';

/** The design the app is drawn in, for what has no palette at hand (text). */
export const DesignContext = createContext<AppDesign>('arches');
export const useDesign = () => useContext(DesignContext);

/** The metal the patterns are laid in, for what has no palette at hand. */
export const MetalContext = createContext<Metal>('gold');
export const useMetal = () => useContext(MetalContext);

type GroundName = 'page' | 'leather' | 'walnut' | 'gold';
const Ground = createContext<GroundName>('page');
/** Says what lies under its children, when it is not the page: what they draw is then coloured for it. */
export const GroundProvider = Ground.Provider;

const grounds = { leather: new WeakMap<ReaderPalette, ReaderPalette>(), walnut: new WeakMap<ReaderPalette, ReaderPalette>(), gold: new WeakMap<ReaderPalette, ReaderPalette>() };
/** Those already made for what lies under them. */
const adapted = new WeakSet<ReaderPalette>();
/** A gilded palette as it is read on leather, on walnut, or on a plate of gold. */
export function groundPalette(p: ReaderPalette, ground: GroundName): ReaderPalette {
  if (ground === 'page' || !p.gilding || adapted.has(p)) return p;
  let made = grounds[ground].get(p);
  if (!made) {
    const g = gild(p), base = ground === 'leather' ? g.leather.base : ground === 'gold' ? METALS[g.metal].flat : '#2A1A0F', ink = ground === 'leather' ? g.hide : ground === 'gold' ? '#2B1A08' : g.wood;
    made = shareGilding(p, { ...p, foreground: ink, mutedForeground: ground === 'leather' ? g.hideMuted : ground === 'gold' ? '#4A3214' : '#CDB893', ornament: ground === 'gold' ? ink : g.foil, ...(ground === 'gold' ? { success: '#0F4A26' } : {}), background: base, card: base, accent: `${ink}22`, accentForeground: ink,
      primary: contrastRatio(p.primary, base) >= 4.5 ? p.primary : g.foil, secondary: `${ink}1C`, secondaryForeground: ink, muted: `${ink}1C`, border: `${ink}33`, input: `${ink}55` });
    grounds[ground].set(p, made);
    adapted.add(made);
  }
  return made;
}
export const useGround = () => useContext(Ground);
/** `p` as it is read where it is drawn. */
export const useGroundPalette = (p: ReaderPalette) => groundPalette(p, useContext(Ground));
