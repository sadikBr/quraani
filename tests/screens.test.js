import { expect, test } from 'bun:test';
import { Glob } from 'bun';

// A phone with navigation buttons draws them over the foot of the page. A page keeps clear of them
// (SafeAreaView's own edges), or says here how else it does.
const OWN_FOOT = {
  'features/adhkar/adhkar-session-screen.tsx': 'its foot ends with the edge',
  'features/quran-reader/components/home/home-screen.tsx': 'the sections along its foot take the inset',
  'features/quran-reader/components/reading/reader-screen.tsx': 'the page runs under them, its tools do not',
};
test('no page leaves its foot under the navigation buttons', async () => {
  const bare = [];
  for await (const file of new Glob('**/*-screen.tsx').scan('src')) {
    const text = await Bun.file(`src/${file}`).text();
    if ([...text.matchAll(/<SafeAreaView[^>]*?edges=\{\[([^\]]*)\]\}/g)].some(([, edges]) => !edges.includes('bottom'))) bare.push(file);
  }
  expect(bare.sort()).toEqual(Object.keys(OWN_FOOT).sort());
});
