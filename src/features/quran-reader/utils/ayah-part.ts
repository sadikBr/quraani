import type { PageAyah } from '../types/reader';

/**
 * An ayah on a page that holds only some of it, as where a thumun starts inside an ayah
 * (`thumun-pages.ts`). The ayah keeps its whole text, which its sheet, its colours and its sharing go
 * by; the page shows its `part`.
 */
export const partStart = (ayah: PageAyah) => ayah.part?.start ?? 0;
export const partText = (ayah: PageAyah) => ayah.part ? ayah.text.slice(ayah.part.start, ayah.part.end) : ayah.text;
/** Its number closes it, so it stands only on the page the ayah ends on. */
export const endsOnPage = (ayah: PageAyah) => !ayah.part || ayah.part.end === ayah.text.length;
