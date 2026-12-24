import { Calendar } from 'lucide-react'
import { languageLocale, type Language } from '@/lib/i18n-config'

const updated: Record<Language, string> = {
  en: 'Updated',
  de: 'Aktualisiert',
  fr: 'Mis à jour',
  es: 'Actualizado',
  ar: 'آخر تحديث',
}

/** The publication date of a post and, when its text changed later, the date of that change. */
export default function PostDates({
  date,
  lastModified,
  lang,
  month,
  iconSize,
}: {
  date: string
  lastModified?: string
  lang: Language
  month: 'short' | 'long'
  iconSize: number
}) {
  const format = (value: string) =>
    new Date(value).toLocaleDateString(languageLocale[lang], { year: 'numeric', month, day: 'numeric', timeZone: 'UTC' })

  return (
    <>
      <span className="flex items-center gap-1">
        <Calendar size={iconSize} aria-hidden="true" />
        <time dateTime={date}>{format(date)}</time>
      </span>
      {lastModified && lastModified > date && (
        <span>
          {updated[lang]} <time dateTime={lastModified}>{format(lastModified)}</time>
        </span>
      )}
    </>
  )
}
