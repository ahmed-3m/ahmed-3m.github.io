'use client'

import RequestCvButton from '@/components/RequestCvButton'
import ScheduleMeetingButton from '@/components/ScheduleMeetingButton'
import FrontDeskButton from '@/components/FrontDeskButton'
import HeroSignal from '@/components/HeroSignal'
import { claimParts } from '@/lib/claims'
import { educationDegrees } from '@/lib/education-copy'
import { useI18n, type TranslationMap } from '@/lib/i18n'
import { portfolioCopy } from '@/lib/portfolio-copy'
import { usePortfolioView } from '@/lib/portfolio-view'

const copy = {
  based: {
    en: 'Based in Linz, Austria',
    de: 'Standort Linz, Österreich',
    fr: 'Basé à Linz, Autriche',
    es: 'Con base en Linz, Austria',
    ar: 'مقيم في لينتس، النمسا',
  },
  title1: {
    en: 'Computer Vision',
    de: 'Computer Vision',
    fr: 'Vision par ordinateur',
    es: 'Visión artificial',
    ar: 'الرؤية الحاسوبية',
  },
  title2: {
    en: 'Diffusion & OOD Research',
    de: 'Diffusion & OOD-Forschung',
    fr: 'Diffusion & Recherche OOD',
    es: 'Difusión e Investigación OOD',
    ar: 'الانتشار وأبحاث OOD',
  },
  title3: {
    en: 'AI Assistants',
    de: 'KI-Assistenten',
    fr: 'Assistants IA',
    es: 'Asistentes de IA',
    ar: 'مساعدون بالذكاء الاصطناعي',
  },
  viewWork: { en: 'View work', de: 'Arbeiten ansehen', fr: 'Voir les projets', es: 'Ver trabajos', ar: 'عرض الأعمال' },
  sections: { en: 'Portfolio sections', de: 'Portfolio-Bereiche', fr: 'Sections du portfolio', es: 'Secciones del portafolio', ar: 'أقسام الملف الشخصي' },
  experience: { en: 'Experience', de: 'Erfahrung', fr: 'Expérience', es: 'Experiencia', ar: 'الخبرة' },
  research: { en: 'Research', de: 'Forschung', fr: 'Recherche', es: 'Investigación', ar: 'الأبحاث' },
  contact: { en: 'Get in touch', de: 'Kontakt', fr: 'Contact', es: 'Contacto', ar: 'تواصل' },
  or: { en: 'or', de: 'oder', fr: 'ou', es: 'o', ar: 'أو' },
  benchmark: {
    en: 'AUROC · CIFAR-10 airplane vs. rest · mean ± SD of three runs, best validation score in training',
    de: 'AUROC · CIFAR-10, Flugzeuge gegen übrige Klassen · Mittelwert ± Standardabweichung aus drei Läufen, bester Validierungswert im Training',
    fr: 'AUROC · CIFAR-10, avions contre les autres classes · moyenne ± écart-type sur trois essais, meilleur score de validation à l’entraînement',
    es: 'AUROC · CIFAR-10, aviones frente al resto · media ± desviación estándar de tres ejecuciones, mejor puntuación de validación durante el entrenamiento',
    ar: 'AUROC · ‏CIFAR-10، الطائرات مقابل بقية الفئات · المتوسط ± الانحراف المعياري عبر ثلاث تجارب، أفضل نتيجة تحقق أثناء التدريب',
  },
  gain: {
    en: 'Mean gain over the baseline without separation loss',
    de: 'Mittlerer Gewinn gegenüber der Baseline ohne Separation Loss',
    fr: 'Gain moyen par rapport à la référence sans separation loss',
    es: 'Mejora media frente a la referencia sin separation loss',
    ar: 'متوسط التحسّن مقارنةً بخط الأساس من دون خسارة الفصل',
  },
} satisfies Record<string, TranslationMap>

export default function Hero() {
  const { t, lang } = useI18n()
  const { setView } = usePortfolioView()
  const mean = claimParts('thesis.mean', lang)
  const gain = claimParts('thesis.gainPp', lang)
  // Split "99.03" / "99,03" so the decimal separator keeps its accent styling.
  const [, meanInt, meanSep, meanFrac] = /^(.*)([.,])(\d+)$/.exec(mean.number) ?? ['', mean.number, '', '']

  return (
    <section id="hero" className="cd-hero" style={{ borderTop: 'none' }}>
      <div className="cd-container">
        <div className="cd-hero-status">
          <span className="cd-open-badge">
            <span className="cd-open-dot" aria-hidden="true" />
            {t(portfolioCopy.availability)}
          </span>
          <span className="cd-hero-eyebrow">{t(copy.based)}</span>
        </div>
        <div className="cd-hero-grid">
          <div className="cd-hero-copy">
            <h1 className="cd-hero-name">
              <bdi>
                Ahmed
                <br />
                Mohammed<span className="cd-hero-dot" aria-hidden="true">.</span>
              </bdi>
            </h1>
            <div className="cd-hero-title">
              <span>{t(copy.title1)}</span>
              <span>{t(copy.title2)}</span>
              <span>{t(copy.title3)}</span>
            </div>
            <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--cd-fg2)]" role="list">
              <li>{t(educationDegrees.masters)} · <bdi>JKU Linz</bdi></li>
              <li>{t(educationDegrees.bachelors)}</li>
            </ul>
            <p className="cd-hero-body" data-speakable>{t(portfolioCopy.lede)}</p>
            <div className="cd-hero-ctas">
              <a href="#projects" className="cd-btn-primary cd-hero-work">{t(copy.viewWork)} <span className="inline-block rtl:rotate-180" aria-hidden="true">&rarr;</span></a>
              <RequestCvButton />
              <button
                type="button"
                className="cd-btn-ghost"
                onClick={() => {
                  setView('concise')
                  window.scrollTo({ top: 0 })
                }}
              >
                {t(portfolioCopy.conciseView)}
              </button>
            </div>
            <div className="cd-hero-secondary">
              <span>{t(copy.or)}</span>
              <ScheduleMeetingButton variant="link" compact className="cd-hero-textlink" />
              <span aria-hidden="true">&middot;</span>
              <FrontDeskButton variant="link" compact className="cd-hero-textlink" />
              <span aria-hidden="true">&middot;</span>
              <a href="#contact" className="cd-hero-textlink">{t(copy.contact)}</a>
            </div>
            <div className="cd-hero-stats">
              <div className="cd-stat">
                <div className="cd-stat-num" dir="ltr">
                  <span className="cd-stat-value">{meanInt}<span className="a">{meanSep}</span>{meanFrac}<span className="u">{mean.unit}</span></span>
                  {' '}<span className="cd-stat-value u">± {mean.spread}{mean.unit}</span>
                </div>
                <div className="cd-stat-label">
                  {t(copy.benchmark)}
                </div>
              </div>
              <div className="cd-stat cd-stat--wide">
                <div className="cd-stat-num" dir="ltr"><span className="cd-stat-value">{gain.number}<span className="g u">{gain.unit.trim()}</span></span></div>
                <div className="cd-stat-label">{t(copy.gain)}</div>
              </div>
            </div>
            <nav className="cd-hero-jump" aria-label={t(copy.sections)}>
              <a href="#projects" className="cd-btn-ghost">{t(portfolioCopy.work)}</a>
              <a href="#experience" className="cd-btn-ghost">{t(copy.experience)}</a>
              <a href="#research" className="cd-btn-ghost">{t(copy.research)}</a>
            </nav>
          </div>
          <div className="cd-hero-visual">
            <HeroSignal />
          </div>
        </div>
      </div>
    </section>
  )
}
