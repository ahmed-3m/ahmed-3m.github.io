import type { TranslationMap } from '@/lib/i18n-config'

export const educationDegrees = {
  masters: {
    en: 'M.Sc. in Artificial Intelligence',
    de: 'M.Sc. in Künstlicher Intelligenz',
    fr: 'M.Sc. en intelligence artificielle',
    es: 'M.Sc. en Inteligencia Artificial',
    ar: 'ماجستير في الذكاء الاصطناعي',
  },
  bachelors: {
    en: 'B.Sc. in Mechatronics Engineering',
    de: 'B.Sc. in Mechatronik',
    fr: 'B.Sc. en génie mécatronique',
    es: 'B.Sc. en Ingeniería Mecatrónica',
    ar: 'بكالوريوس في هندسة الميكاترونكس',
  },
} satisfies Record<string, TranslationMap>
