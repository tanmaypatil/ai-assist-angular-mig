import type { Locator, Page } from '@playwright/test';

/**
 * Every element whose data-testid STARTS WITH the given prefix.
 * Example: prefix "approval-row-" finds "approval-row-L048", "approval-row-L045", ...
 * (In CSS, [attribute^="value"] means "attribute starts with value".)
 * Pass a tag name to look only at that kind of element, e.g. 'tr' for table rows.
 */
export function elementsWithTestIdStartingWith(page: Page, prefix: string, tagName = ''): Locator {
  return page.locator(`${tagName}[data-testid^="${prefix}"]`);
}

/**
 * The part of each matching data-testid AFTER the prefix, in the order shown on the page.
 * Example: rows "approval-row-L048" and "approval-row-L045" with prefix "approval-row-"
 *          give ['L048', 'L045'].
 */
export async function idsAfterPrefix(page: Page, prefix: string, tagName = ''): Promise<string[]> {
  const elements = elementsWithTestIdStartingWith(page, prefix, tagName);
  // Read all the attributes in ONE step inside the browser. Reading them one by one would hang
  // when a row disappears halfway, for example while a grid is being filtered.
  const fullTestIds = await elements.evaluateAll(
    (found) => found.map((element) => element.getAttribute('data-testid') || ''));
  return fullTestIds.map((fullTestId) => fullTestId.substring(prefix.length));   // "approval-row-L048" -> "L048"
}
