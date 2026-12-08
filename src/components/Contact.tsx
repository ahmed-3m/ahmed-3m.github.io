'use client'

import RequestCvButton from '@/components/RequestCvButton'
import ScheduleMeetingButton from '@/components/ScheduleMeetingButton'
import FrontDeskButton from '@/components/FrontDeskButton'
import { contactCopy as copy, contactEmail, contactSocials, elbostanRepository } from '@/lib/contact'
import { useI18n } from '@/lib/i18n'

export default function Contact() {
  const { t } = useI18n()

  return (
    <section id="contact" className="cd-section cd-contact-section">
      <div className="cd-container">
        <div className="cd-section-eyebrow" style={{ justifyContent: 'center', marginBottom: 16 }}>
          {t(copy.eyebrow)}
        </div>

        <h2 className="cd-contact-heading">
          {t(copy.titleA)} <span className="outline">{t(copy.titleB)}</span> {t(copy.titleC)}
        </h2>

        <p className="cd-contact-sub" style={{ marginBottom: 8 }}>{t(copy.sub)}</p>
        <p className="mb-9 text-sm text-[var(--cd-fg3)]">{t(copy.workPermit)}</p>

        <p className="mb-4">
          <a className="portfolio-text-link" href={elbostanRepository}>{t(copy.shopExample)}</a>
        </p>
        <div className="cd-contact-links">
          {contactSocials.map((social) => (
            <a key={social.href} href={social.href} target="_blank" rel="noopener noreferrer" className="cd-contact-link">
              {social.label} <span className="inline-block rtl:rotate-180" aria-hidden="true">&rarr;</span>
            </a>
          ))}
          <ScheduleMeetingButton variant="link" />
          <FrontDeskButton variant="link" />
          <RequestCvButton variant="link" />
        </div>

        <a href={`mailto:${contactEmail}`} className="cd-contact-email">
          {contactEmail}
        </a>
      </div>
    </section>
  )
}
