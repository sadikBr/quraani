/** A page in the app's stack, as the navigation keeps it. */
export interface StackPage { name: string; params?: object }

/**
 * How many pages to go back from the one at `index` to where it was opened from; 0 when it was
 * opened alone (from a link or a notification). The pages that led to it are passed over: the same
 * goal's page, left behind by reading from it, and, for a goal made just now (`made` in its page's
 * params), those it was made on.
 */
export function pagesBack(pages: readonly StackPage[], index: number): number {
  const of = (page: StackPage) => page.params as { id?: string; made?: string } | undefined;
  const here = pages[index], goal = here.name === 'plans/[id]' ? of(here)?.id : undefined;
  let made = !!goal && of(here)?.made === '1', to = index - 1;
  for (; to >= 0; to--) {
    const page = pages[to];
    if (goal && page.name === 'plans/[id]' && of(page)?.id === goal) made ||= of(page)?.made === '1';
    else if (!(made && page.name === 'plans/new')) break;
  }
  return to < 0 ? 0 : index - to;
}
