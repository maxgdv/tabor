import { expect, test, type Page } from '@playwright/test';
import { openChapter } from './helpers';

// El buscador de la cabecera, usado desde el lector. Sus resultados se
// despliegan por encima de la barra de migas y del texto del capítulo, y en
// diciembre de 2026 se descubrió que quedaban pintados por debajo: se veían a
// medias y el toque lo recibía el texto de detrás. Los tests unitarios no ven
// el orden de apilamiento; hace falta la página abierta.

const searchInput = (page: Page) => page.getByRole('combobox', { name: 'Buscar en la Biblia' });
const options = (page: Page) => page.locator('#search-results [role="option"]');

/**
 * Cuántas opciones visibles NO son lo que hay arriba del todo en su propio
 * centro, es decir, están tapadas por otra cosa de la página.
 */
async function coveredOptions(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const list = document.getElementById('search-results');
    if (!list) throw new Error('No hay lista de resultados');
    const listBox = list.getBoundingClientRect();
    return [...list.querySelectorAll<HTMLElement>('[role="option"]')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        // Las que quedan fuera del recorte de la lista (hay que desplazarla)
        // o de la ventana no cuentan: ahí no se puede tocar nada.
        if (y < listBox.top || y > listBox.bottom || y > window.innerHeight) return false;
        const top = document.elementFromPoint(x, y);
        return !top || !list.contains(top);
      })
      .map((el) => el.textContent?.trim() ?? '');
  });
}

test.describe('buscador desde el lector', () => {
  test('los resultados quedan por encima del texto y se pueden pulsar', async ({ page }) => {
    await openChapter(page);
    await searchInput(page).click();
    await searchInput(page).pressSequentially('Mt 5');
    await expect(options(page).first()).toBeVisible();

    expect(await coveredOptions(page)).toEqual([]);

    await options(page).first().click();
    await expect(page).toHaveURL(/\/es\/leer\/mat\/5$/);
  });

  test.describe('en un móvil', () => {
    // Aquí el buscador baja a su propia línea y la lista cae de lleno sobre
    // el panel de texto, que es donde se vio el fallo.
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('los resultados quedan por encima del texto y se pueden tocar', async ({ page }) => {
      await page.goto('/es/leer/mat/4');
      await expect(page.locator('[data-verse="1"]')).toBeVisible();
      await searchInput(page).tap();
      await searchInput(page).pressSequentially('Mt 5');
      await expect(options(page).first()).toBeVisible();

      expect(await coveredOptions(page)).toEqual([]);

      await options(page).first().tap();
      await expect(page).toHaveURL(/\/es\/leer\/mat\/5$/);
    });
  });
});
