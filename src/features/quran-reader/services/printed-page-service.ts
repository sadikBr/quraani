import { createPrintedPageLoader } from './printed-page-loader';
import { createPrintedPageCache } from './printed-page-cache';
import { preparePageWhenIdle } from './page-preparation';
import { hasMushaf, savedPage } from '@/features/offline/library';
import { contentStorage } from '../storage/content-storage';
import type { QuranPage } from '../types/reader';

import { editionForMushaf } from '../riwayat';
async function download(page: QuranPage): Promise<string> {
  const { pageSource } = editionForMushaf(page.mushafId);
  // From the downloaded mushaf when it is on the phone, unpacked between frames.
  const saved = hasMushaf(pageSource) ? await preparePageWhenIdle(() => savedPage(pageSource, page.number)) : null;
  if (saved) return saved;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`https://quranpedia.net/api/page/${pageSource}/${page.number}`, { signal: controller.signal });
    if (!response.ok) throw new Error('The page server could not provide this mushaf page');
    return await response.text();
  } finally { clearTimeout(timeout); }
}

const diskCache = createPrintedPageCache({
  storage: contentStorage, download, prepare: preparePageWhenIdle,
  onRefresh: (page, artwork) => loader.update(page, artwork),
});
const loader = createPrintedPageLoader(diskCache.load);
export const loadPrintedPage = loader.load;
export const getCachedPrintedPage = loader.peek;
export const preloadPrintedPages = loader.prefetch;
export { deferPrintedPagePreparation, setPrintedPageInteraction, waitForPagePreparation } from './page-preparation';
