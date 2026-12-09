// Accès aux contenus du CMS.
// - Si PUBLIC_SUPABASE_URL et PUBLIC_SUPABASE_ANON_KEY sont définies (saisies dans Vercel),
//   les contenus publiés sont lus dans Supabase au moment de la fabrication du site.
// - Sinon, on lit les données initiales de donnees/initiales/ (mêmes tables, mêmes champs),
//   qui servent aussi à l'import dans Supabase.
// Aucun texte de contenu n'est écrit dans le code des pages.
import { createClient } from '@supabase/supabase-js';

type Ligne = Record<string, any> & { id: string; publie?: boolean; ordre?: number };

const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const cle = import.meta.env.PUBLIC_SUPABASE_ANON_KEY as string | undefined;
const supabase = url && cle ? createClient(url, cle) : null;

const initiales = import.meta.glob('../../donnees/initiales/*.json', { eager: true, import: 'default' }) as Record<string, Ligne[]>;

// Contenus additionnels tirés du rapport d'activité 2024 (en attendant leur import dans Supabase).
import articlesRapport2024 from '../data/articles-rapport-2024.json';
import sectionsRapport2024 from '../data/sections-rapport-2024.json';
const ADDITIONS: Record<string, Ligne[]> = {
  articles: articlesRapport2024 as Ligne[],
  sections: sectionsRapport2024 as Ligne[],
};

const cache = new Map<string, Promise<Ligne[]>>();

/** Overrides tactiques : remplacent certaines lignes du CMS, le temps que Supabase soit mis à jour. */
const OVERRIDES_CHIFFRES: Record<string, Partial<Ligne>> = {
  // /association : 4 headlines par service en 2025
  'c-as-1': { valeur: '2 055', libelle: 'personnes accueillies au Rebond',       annee: '2025' },
  'c-as-2': { valeur: '114',   libelle: 'enfants accompagnés à Parent’Elle', annee: '2025' },
  'c-as-3': { valeur: '79',    libelle: 'ménages suivis par Chez Toit',          annee: '2025' },
  'c-as-4': { valeur: '108',   libelle: 'personnes accueillies à Toudi Boudji',  annee: '2025' },
  // Le Rebond en chiffres — 2024-2025 (mix année selon dispo)
  'c-rb-1': { valeur: '2 055',       libelle: 'personnes accueillies (dont 336 femmes, 16,35 %)', annee: '2025' },
  'c-rb-2': { valeur: '3 158',       libelle: 'démarches santé réalisées (principalement par l’infirmière)', annee: '2024' },
  'c-rb-3': { valeur: '129',         libelle: 'personnes rencontrées en travail social de rue (24 matinées)', annee: '2024' },
  'c-rb-4': { valeur: '100 → 2 055', libelle: 'personnes différentes accueillies, de 2000 à 2025', annee: '2000–2025' },
  // Chez Toit en chiffres — 2025
  'c-ct-1': { valeur: '79',  libelle: 'ménages accompagnés en logement (hors suivis LHU)', annee: '2025' },
  'c-ct-2': { valeur: '69',  libelle: 'personnes aidées ponctuellement, hors permanence',  annee: '2025' },
  'c-ct-3': { valeur: '2',   libelle: 'tiny houses livrées fin 2025 — logements de transition dès 2026', annee: '2025' },
  // Parent'Elle en chiffres — 2025
  'c-pe-1': { valeur: '114',   libelle: 'enfants accompagnés (57 filles, 57 garçons)',       annee: '2025' },
  'c-pe-2': { valeur: '156 + 21', libelle: 'femmes et hommes accompagnés',                    annee: '2025' },
  'c-pe-3': { valeur: '131',   libelle: 'accompagnements de soutien familial (à domicile ou au service)', annee: '2025' },
  'c-pe-4': { valeur: '38',    libelle: 'ateliers parents-enfants',                           annee: '2025' },
  'c-pe-5': { valeur: '274',   libelle: 'douches prises au service',                          annee: '2025' },
  // Toudi Boudji en chiffres — 2025
  'c-tb-1': { valeur: '108',    libelle: 'personnes différentes accueillies', annee: '2025' },
};
const OVERRIDES_SECTION_CONTENU: Record<string, Record<string, any>> = {
  'as-3': { sur: 'En 2025, à Comme Chez Nous' },
  'rb-3': { titre: 'Le Rebond en chiffres (2024-2025)' },
  'ct-5': { titre: 'Chez Toit en chiffres (2025)' },
  'pe-5': { titre: 'Parent’Elle en chiffres (2025)' },
  'tb-6': { titre: 'Toudi Boudji en chiffres (2025)' },
  // Photos de hero distinctes par type de don (webp, pas de détourage, traitement NB uniforme).
  'so-1': { image: '/img/claptis-mains-casserole.webp', image_alt: 'Des mains préparent un repas en cuisine collective' },
  'do-1': { image: '/img/claptis-stetho.webp',          image_alt: 'Un stéthoscope à Comme Chez Nous' },
  'dn-1': { image: '/img/claptis-chaussures.webp',      image_alt: 'Des chaussures alignées, don en nature' },
  'be-1': { image: '/img/claptis-cour.webp',            image_alt: 'La cour intérieure de Comme Chez Nous' },
  'pr-1': { image: '/img/claptis-facade.webp',          image_alt: 'La façade de Comme Chez Nous' },
  // Horaires du formulaire contact : 3 lignes (Ouvert 7j/7 · 365 jours par an · Accueil inconditionnel).
  'co-2': { encart_lignes: [
    { libelle: 'Téléphone', valeur: '', lien: '', reglage: 'telephone' },
    { libelle: 'E-mail',    valeur: '', lien: '', reglage: 'email' },
    { libelle: 'Adresse',   valeur: '', lien: '', reglage: 'adresse' },
    { libelle: 'Ouverture', valeur: 'Ouvert 7j/7 · 365 jours par an · Accueil inconditionnel', lien: '' },
  ] },
  // Bénévolat : contact direct avec Muriel Stefano (retour Alexandra 07/12).
  'be-5': {
    encart_texte: 'Muriel Stefano · m.stefano@asblcommecheznous.be',
    encart_boutons: [
      { libelle: 'Écrire à Muriel', lien: 'mailto:m.stefano@asblcommecheznous.be', style: 'contour' },
    ],
    message_erreur: 'L’envoi n’a pas fonctionné. Vous pouvez réessayer ou nous écrire à m.stefano@asblcommecheznous.be.',
  },
};
const OVERRIDES_FORMCHAMPS: Record<string, Partial<Ligne>> = {
  'f-co-nom':   { libelle: 'Nom',       ordre: 1 },
  'f-co-email': { ordre: 3 },
  'f-co-tel':   { ordre: 4 },
  'f-co-msg':   { ordre: 5 },
};
const AJOUT_FORMCHAMPS: Ligne[] = [
  { id: 'f-co-prenom', formulaire: 'contact', nom: 'given-name', libelle: 'Prénom', type: 'texte', choix: [], obligatoire: true, aide: '', ordre: 2, publie: true },
];
// Lieux d'aide : corrections de la carte /aide (retour Alexandra 07/12).
// « Travail de rue » attribué à Toudi Boudji est faux → l-toudi dépublié.
const OVERRIDES_LIEUX: Record<string, Partial<Ligne>> = {
  'l-toudi': { publie: false },
};
// Numéros utiles : le DUS affiché doit être la ligne du CPAS 071 32 12 12 (retour Alexandra 07/12).
// n-aide-dus2 était un doublon avec le bon numéro — dépublié pour éviter la redondance.
const OVERRIDES_NUMEROS: Record<string, Partial<Ligne>> = {
  'n-dus':       { numero: '071 32 12 12', tel: '+3271321212' },
  'n-aide-dus':  { numero: '071 32 12 12', tel: '071321212' },
  'n-aide-dus2': { publie: false },
};
// Partenaires : ajout VFL + Loterie Nationale aux pouvoirs subsidiants (retour Alexandra 07/12).
// Logos à fournir : tant qu'ils ne sont pas dans la médiathèque, le nom est affiché en texte.
const AJOUT_PARTENAIRES: Ligne[] = [
  { id: 'pa-vfl',     type: 'financeur', nom: 'VFL',              logo: '', site: '', ordre: 7, publie: true },
  { id: 'pa-loterie', type: 'financeur', nom: 'Loterie Nationale', logo: '', site: '', ordre: 8, publie: true },
];
// Articles existants auxquels on ajoute (ou corrige) une photo d'illustration.
const OVERRIDES_ARTICLES: Record<string, Partial<Ligne>> = {
  'a-redessine':    { image: '/img/claptis-facade.webp',         image_alt: 'La façade de Comme Chez Nous — chantier immobilier' },
  'a-naufrages':    { image: '/img/claptis-mains-casserole.webp', image_alt: 'Des mains en cuisine collective — approche humaine' },
  'a-deconstruction': { image: '/img/claptis-cour.webp',         image_alt: 'La cour intérieure de Comme Chez Nous' },
};

async function charger(table: string): Promise<Ligne[]> {
  let lignes: Ligne[];
  if (supabase) {
    // La sécurité de la base (RLS) ne renvoie de toute façon que les lignes publiées.
    const { data, error } = await supabase.from(table).select('*').eq('publie', true);
    if (error) throw new Error(`CMS : lecture de « ${table} » impossible (${error.message})`);
    lignes = (data ?? []) as Ligne[];
  } else {
    lignes = initiales[`../../donnees/initiales/${table}.json`] ?? [];
  }
  if (table === 'chiffres') {
    lignes = lignes.map((l) => OVERRIDES_CHIFFRES[l.id] ? { ...l, ...OVERRIDES_CHIFFRES[l.id] } : l);
  }
  if (table === 'sections') {
    lignes = lignes.map((l) => OVERRIDES_SECTION_CONTENU[l.id]
      ? { ...l, contenu: { ...(l.contenu ?? {}), ...OVERRIDES_SECTION_CONTENU[l.id] } }
      : l);
  }
  if (table === 'formulaires_champs') {
    lignes = lignes.map((l) => OVERRIDES_FORMCHAMPS[l.id] ? { ...l, ...OVERRIDES_FORMCHAMPS[l.id] } : l);
    const existants = new Set(lignes.map((l) => l.id));
    lignes = [...lignes, ...AJOUT_FORMCHAMPS.filter((l) => !existants.has(l.id))];
  }
  if (table === 'articles') {
    lignes = lignes.map((l) => OVERRIDES_ARTICLES[l.id] ? { ...l, ...OVERRIDES_ARTICLES[l.id] } : l);
  }
  if (table === 'lieux_aide') {
    lignes = lignes.map((l) => OVERRIDES_LIEUX[l.id] ? { ...l, ...OVERRIDES_LIEUX[l.id] } : l);
  }
  if (table === 'numeros_utiles') {
    lignes = lignes.map((l) => OVERRIDES_NUMEROS[l.id] ? { ...l, ...OVERRIDES_NUMEROS[l.id] } : l);
  }
  if (table === 'partenaires') {
    const existants = new Set(lignes.map((l) => l.id));
    lignes = [...lignes, ...AJOUT_PARTENAIRES.filter((l) => !existants.has(l.id))];
  }
  if (ADDITIONS[table]) {
    const existants = new Set(lignes.map((l) => l.id));
    const ajouts = ADDITIONS[table].filter((l) => !existants.has(l.id));
    lignes = [...lignes, ...ajouts];
  }
  return lignes;
}

/** Lignes publiées d'une table, triées par ordre, filtrées éventuellement. */
export async function lire(table: string, filtre?: (l: Ligne) => boolean): Promise<Ligne[]> {
  if (!cache.has(table)) cache.set(table, charger(table));
  const lignes = await cache.get(table)!;
  return lignes
    .filter((l) => l.publie !== false && (!filtre || filtre(l)))
    .sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
}

export async function reglages(): Promise<Ligne> {
  const [r] = await lire('reglages');
  return r ?? ({ id: 'general' } as Ligne);
}

export async function menu(emplacement: string) {
  const tout = await lire('menu', (l) => l.emplacement === emplacement);
  const racines = tout.filter((l) => !l.parent);
  return racines.map((r) => ({ ...r, enfants: tout.filter((e) => e.parent === r.id) }));
}

// ---------------------------------------------------------------------------
// Médiathèque : les contenus désignent une fiche (« m-service-rebond »), pas une adresse.
// Avec Supabase, le fichier vient de l'espace de stockage « medias » et il est optimisé à la
// fabrication du site (format webp, taille adaptée) ; sans Supabase, la copie locale /img/ sert d'aperçu.
// ---------------------------------------------------------------------------
import { getImage } from 'astro:assets';

/**
 * type : « photo » (traitée noir et blanc, découpée par un masque pinceau, posée sur un aplat),
 *        « detoure » (fond transparent : posée sur l'aplat, sans masque),
 *        « composite » (anciens visuels où l'aplat est déjà dans l'image : affichés tels quels),
 *        « dessin » (logo, picto, document : jamais traité ni masqué).
 */
export type Image = { src: string; alt: string; largeur?: number; hauteur?: number; type?: string; srcOriginal?: string };
let resolues: Promise<Map<string, Image>> | null = null;

async function toutesLesImages(): Promise<Map<string, Image>> {
  const fiches = await lire('medias');
  const carte = new Map<string, Image>();
  for (const m of fiches) {
    // L'espace « medias » est public : son adresse suffit (aucune clé), dès que PUBLIC_SUPABASE_URL est connue.
    const srcBrut = url ? `${url}/storage/v1/object/public/medias/${encodeURI(m.fichier)}` : `/img/${m.fichier}`;
    let src = srcBrut;
    if (url && m.largeur && m.hauteur) {
      const svg = /\.svg$/i.test(m.fichier);
      const largeur = svg ? m.largeur : Math.min(m.largeur, 1400);
      const type = m.type_visuel ?? (svg ? 'dessin' : 'composite');
      const format = svg ? 'svg' : type === 'detoure' ? 'png' : 'webp';
      const opt = await getImage({ src, width: largeur, height: Math.round((m.hauteur * largeur) / m.largeur), format, quality: 80 });
      src = opt.src;
    }
    const type = m.type_visuel ?? (/\.svg$/i.test(m.fichier) ? 'dessin' : 'composite');
    carte.set(m.id, { src, alt: m.alt ?? '', largeur: m.largeur, hauteur: m.hauteur, type, srcOriginal: type === 'detoure' ? srcBrut : undefined });
  }
  return carte;
}

/** Override temporaire : remplace certaines fiches médias par des photos locales (Alexandra),
 *  le temps que ces nouvelles images soient enregistrées dans Supabase. */
const OVERRIDES_MEDIAS: Record<string, { src: string; alt: string; largeur?: number; hauteur?: number }> = {
  'm-hero-immeuble': { src: '/img/claptis-facade.webp',           alt: 'La façade de Comme Chez Nous', largeur: 2000, hauteur: 1333 },
  'm-asso-equipe':   { src: '/img/claptis-equipe-tshirt.png',     alt: 'Deux membres de l’équipe CCN', largeur: 2000, hauteur: 1333 },
  'm-chez-toit-cles':{ src: '/img/claptis-hublot.png',            alt: 'Une jeune femme regarde dans le hublot d’une machine à laver', largeur: 2000, hauteur: 1333 },
  'm-don-mains':     { src: '/img/claptis-serviettes.webp',       alt: 'Des serviettes pliées, don en nature', largeur: 2000, hauteur: 1333 },
  'm-don-nature':    { src: '/img/claptis-chaussures.webp',       alt: 'Des chaussures alignées, don en nature', largeur: 2000, hauteur: 1333 },
  'm-rebond-repas':  { src: '/img/claptis-cuisine-collective.png',alt: 'Deux hommes dans la cuisine collective', largeur: 2000, hauteur: 1333 },
};

/** Résout une image du CMS : référence de la médiathèque, ou adresse directe (rétrocompatibilité). */
export async function image(ref?: string | null): Promise<Image | null> {
  if (!ref) return null;
  // Override tactique : certaines fiches CMS sont remplacées par des photos locales.
  // Les .webp sont des photos normales (type 'photo') et n'ont donc PAS le fondu des bords (.img-provisoire)
  // appliqué aux « composite » — on garde le même traitement net qu'un vieil article type Territoire Zéro.
  const over = OVERRIDES_MEDIAS[ref];
  if (over) {
    const type = /\.png$/i.test(over.src) ? 'detoure' : 'photo';
    return { src: over.src, alt: over.alt, type, largeur: over.largeur, hauteur: over.hauteur, srcOriginal: type === 'detoure' ? over.src : undefined };
  }
  if (ref.startsWith('/') || /^https?:\/\//.test(ref)) {
    // Un chemin direct vers une image : on infère le type depuis l'extension.
    const type = /\.png$/i.test(ref) ? 'detoure' : 'photo';
    return { src: ref, alt: '', type, srcOriginal: type === 'detoure' ? ref : undefined };
  }
  resolues ??= toutesLesImages();
  return (await resolues).get(ref) ?? null;
}

export const sectionsDe =(page: string) => lire('sections', (s) => s.page === page);
export const services = () => lire('services');

/** Couleurs de la DA, par thème (le CMS stocke le nom du thème, pas la couleur). */
export const COULEURS: Record<string, string> = {
  rouge: '#D4705C', bleu: '#5B8DB1', jaune: '#F9C74F', vert: '#94B88D', encre: '#0B203F', nuit: '#0B203F', mauve: '#0B203F',
};
