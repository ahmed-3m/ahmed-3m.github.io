import type { TranslationMap } from '@/lib/i18n-config'

export const contactEmail = 'ahmed.mo.0595@gmail.com'
export const elbostanRepository = 'https://github.com/ahmed-3m/Elbostan-Pazar-bot'

export const contactSocials = [
  { label: 'GitHub', href: 'https://github.com/ahmed-3m' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ahmed-3m/' },
  { label: 'Hugging Face', href: 'https://huggingface.co/ahmed-3m' },
  { label: 'ORCID', href: 'https://orcid.org/0009-0004-8934-1270' },
  { label: 'W&B', href: 'https://wandb.ai/ahmed-mu-0593' },
  // TODO(owner): re-enable with new X account
  // { label: 'X / Twitter', href: 'https://x.com/Ahmed_mo_93' },
]

export const contactCopy = {
  eyebrow: { en: '// Contact', de: '// Kontakt', fr: '// Contact', es: '// Contacto', ar: '// التواصل' },
  titleA: { en: "Let's build", de: 'Lass uns', fr: 'Construisons', es: 'Construyamos', ar: 'لنبنِ' },
  titleB: { en: 'something', de: 'etwas', fr: 'quelque chose', es: 'algo', ar: 'شيئاً' },
  titleC: { en: 'extraordinary', de: 'Außergewöhnliches bauen', fr: 'd\'extraordinaire', es: 'extraordinario', ar: 'استثنائياً' },
  title: { en: 'Contact', de: 'Kontakt', fr: 'Contact', es: 'Contacto', ar: 'تواصل' },
  sub: {
    en: 'Open to AI/ML roles, research collaborations, and product partnerships.',
    de: 'Offen für AI/ML-Rollen, Forschungskooperationen und Produktpartnerschaften.',
    fr: "Ouvert aux rôles IA/ML, collaborations de recherche et partenariats produit.",
    es: 'Abierto a roles de IA/ML, colaboraciones de investigación y alianzas de producto.',
    ar: 'متاح لأدوار الذكاء الاصطناعي، وتعاونات البحث، وشراكات المنتجات.',
  },
  shopExample: {
    en: "The Elbostan shop bot answers customer questions about prices, opening hours, and delivery.",
    de: "Der Chatbot von Elbostan beantwortet Kundenfragen zu Preisen, Öffnungszeiten und Lieferung.",
    fr: "Le bot de la boutique Elbostan répond aux questions sur les prix, les horaires et la livraison.",
    es: "El bot de la tienda Elbostan responde a preguntas sobre precios, horarios y entregas.",
    ar: "يجيب مساعد متجر البستان عن أسئلة العملاء حول الأسعار وساعات العمل والتوصيل.",
  },
  workPermit: {
    en: 'Based in Linz, Austria · Eligible for Austria’s Rot-Weiß-Rot Karte für Studienabsolventen (no labour-market test).',
    de: 'Standort Linz, Österreich · Berechtigt für die Rot-Weiß-Rot-Karte für Studienabsolventen (ohne Arbeitsmarktprüfung).',
    fr: 'Basé à Linz, Autriche · Éligible à la Rot-Weiß-Rot Karte für Studienabsolventen (sans test du marché du travail).',
    es: 'Con base en Linz, Austria · Elegible para la Rot-Weiß-Rot Karte für Studienabsolventen (sin prueba del mercado laboral).',
    ar: 'مقيم في لينتس، النمسا · مؤهل لبطاقة Rot-Weiß-Rot Karte für Studienabsolventen (دون اختبار سوق العمل).',
  },
} satisfies Record<string, TranslationMap>
