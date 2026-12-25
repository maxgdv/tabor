import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { getLiturgicalSeason, getUpcomingSeason } from '@/lib/liturgical';
import type { LiturgicalSeason } from '@/lib/routes';
import { getVerseOfDayContent } from '@/lib/verse-of-day-content';
import { ReadCta } from '@/components/ReadCta';
import { SeasonHighlight } from '@/components/SeasonHighlight';
import { SituationPlansSection } from '@/components/plans/SituationPlansSection';
import { VerseOfDayCard } from '@/components/VerseOfDayCard';

const SEASONS: readonly LiturgicalSeason[] = [
  'adviento',
  'navidad',
  'cuaresma',
  'semana-santa',
  'pascua',
];

// La portada se sirve desde la CDN y se regenera cada hora, igual que
// /versiculo-del-dia: lo único que cambia en ella es el versículo (a diario)
// y el tiempo litúrgico (cada varias semanas). Antes se renderizaba en cada
// visita solo porque leía `searchParams`, y era la ruta que más funciones
// gastaba del sitio: todas las páginas la precargan desde el logo de la
// cabecera (104 invocaciones en 12 h, nov-2026).
export const revalidate = 3600;

export default async function HomePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tPlaces, tVisit] = await Promise.all([
    getTranslations('home'),
    getTranslations('places'),
    getTranslations('visit'),
  ]);

  // Tiempo litúrgico actual. En desarrollo, ?season= permite previsualizar
  // cualquiera fuera de fecha (útil para revisar el diseño en Tiempo
  // Ordinario). Solo en desarrollo: en producción `searchParams` no se toca,
  // porque leerlo —aunque sea para ignorarlo— saca la página de la CDN.
  const query = process.env.NODE_ENV === 'development' ? await searchParams : {};
  const preview = typeof query.season === 'string' ? query.season : undefined;
  const season = SEASONS.includes(preview as LiturgicalSeason)
    ? (preview as LiturgicalSeason)
    : getLiturgicalSeason(new Date());
  const upcoming = getUpcomingSeason(new Date());

  const principles = ['rigor', 'calm', 'privacy', 'access'] as const;

  // Contenido fresco del día. Si el pasaje no estuviera disponible en la
  // versión de este idioma, la portada simplemente no muestra el bloque.
  const verse = await getVerseOfDayContent(locale);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-16 sm:py-24">
      <section className="text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-stone-500">Tabor</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold text-stone-800 sm:text-5xl dark:text-sand-100">
          {t('tagline')}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-stone-600 dark:text-sand-200">
          {t('lede')}
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {/* «Comenzar a leer», o «Seguir leyendo · Mateo 4» para quien ya
              leyó algo en este dispositivo (se resuelve en el navegador). */}
          <ReadCta />
          <Link
            href="/leer/gen/12"
            className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-5 py-3 font-sans text-sm font-medium text-stone-700 hover:border-lapis-500 hover:text-lapis-600 dark:border-stone-600 dark:text-sand-100 dark:hover:border-lapis-500"
          >
            {t('ctaExplore')}
            <span className="text-xs opacity-80">· Génesis 12</span>
          </Link>
          <Link
            href="/planes"
            prefetch={false}
            className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-5 py-3 font-sans text-sm font-medium text-stone-700 hover:border-lapis-500 hover:text-lapis-600 dark:border-stone-600 dark:text-sand-100 dark:hover:border-lapis-500"
          >
            {t('ctaPlans')}
          </Link>
          <Link
            href="/rutas"
            className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-5 py-3 font-sans text-sm font-medium text-stone-700 hover:border-lapis-500 hover:text-lapis-600 dark:border-stone-600 dark:text-sand-100 dark:hover:border-lapis-500"
          >
            {t('ctaRoutes')}
          </Link>
          <Link
            href="/lugares"
            className="inline-flex items-center gap-2 rounded-md border border-stone-300 px-5 py-3 font-sans text-sm font-medium text-stone-700 hover:border-lapis-500 hover:text-lapis-600 dark:border-stone-600 dark:text-sand-100 dark:hover:border-lapis-500"
          >
            {tPlaces('title')}
          </Link>
        </div>
      </section>

      {/* Justo bajo el héroe: es lo único que cambia cada día, y quien vuelve
          a la portada viene a buscarlo. */}
      {verse && <VerseOfDayCard content={verse} locale={locale} />}

      {/* Pegado al versículo: es lo único de la portada que caduca. Estuvo
          más abajo, tras los planes de situación y la guía, y en Navidad de
          2026 había que buscarlo. En Tiempo Ordinario no se pinta y la
          portada queda como siempre. */}
      {season && <SeasonHighlight season={season} locale={locale} />}
      {upcoming && (
        <SeasonHighlight season={upcoming.season} startsOn={upcoming.startsOn} locale={locale} />
      )}

      {/* No depende del calendario: se busca el día que hace falta. */}
      <SituationPlansSection locale={locale} />

      {/* Enlace directo a la guía, no al hub: es la página que el proyecto
          quiere que se enlace desde fuera, y la portada es el sitio del que
          más fuerza recibe. Tampoco depende del calendario: quien planea un
          viaje lo planea en cualquier mes. Un botón más en la fila de arriba
          no valía —seis píldoras en un móvil no las lee nadie— y esto necesita
          dos líneas para explicarse. */}
      <section className="mt-16 rounded-lg border border-sand-300 bg-sand-100/70 p-8 dark:border-stone-600 dark:bg-stone-800/70">
        <h2 className="font-serif text-2xl text-stone-800 dark:text-sand-100">
          {tVisit('promo.homeTitle')}
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-stone-700 dark:text-sand-200">
          {tVisit('promo.homeBody')}
        </p>
        <Link
          href="/visitar/tierra-santa"
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-lapis-500 px-5 py-3 font-sans text-sm font-medium text-white hover:bg-lapis-600"
        >
          {tVisit('promo.homeCta')}
        </Link>
      </section>

      <section className="mt-20 rounded-lg border border-sand-200 bg-white/60 p-8 dark:border-stone-700 dark:bg-stone-800/60">
        <h2 className="font-serif text-xl text-stone-800 dark:text-sand-100">{t('now.title')}</h2>
        <p className="mt-3 text-stone-600 dark:text-sand-200">{t('now.body')}</p>
      </section>

      <section className="mt-16">
        <h2 className="font-serif text-2xl text-stone-800 dark:text-sand-100">
          {t('principles.title')}
        </h2>
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {principles.map((key) => (
            <li
              key={key}
              className="rounded-lg border border-sand-200 bg-white/60 p-5 dark:border-stone-700 dark:bg-stone-800/60"
            >
              <h3 className="font-sans text-base font-semibold text-stone-800 dark:text-sand-100">
                {t(`principles.${key}.title`)}
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-sand-200">
                {t(`principles.${key}.body`)}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
