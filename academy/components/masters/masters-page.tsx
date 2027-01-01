import { getCare } from '../../lib/care'
import { mastersCopy } from '../../lib/masters-copy'
import { shellUrl } from '../../lib/paths'
import type { Locale } from '../../lib/registry'
import { CareForm } from '../care-form'

export function MastersPage({ locale }: { locale: Locale }) {
  const t = mastersCopy[locale]
  const topic = 'lead'
  const form = {
    ...getCare(locale, topic).form,
    messageLabel: t.messageLabel,
    messageHint: '',
    emailLabel: t.emailLabel,
    emailHint: '',
    requiredError: t.requiredError,
  }

  return (
    <main className="masters-page">
      <section className="masters-hero">
        <div className="masters-width">
          <h1>{t.title}</h1>
          <p>{t.lead}</p>
          <a className="a-btn-dark" href="#start">{t.write}</a>
        </div>
      </section>

      <section className="masters-width" aria-labelledby="masters-principles">
        <h2 id="masters-principles">{t.principlesTitle}</h2>
        <ul className="masters-principles">
          {t.principles.map(([title, text]) => (
            <li key={title}><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ul>
      </section>

      <section id="ways" aria-labelledby="masters-ways">
        <div className="masters-width">
          <h2 id="masters-ways">{t.waysTitle}</h2>
          <ul className="masters-ways">
            {t.ways.map(([title, text]) => (
              <li key={title}><h3>{title}</h3><p>{text}</p></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="masters-contributions">
        <div className="masters-width masters-columns">
          {t.contributions.map(([title, text]) => (
            <div key={title}><h2>{title}</h2><p>{text}</p></div>
          ))}
        </div>
      </section>

      <section className="masters-width masters-money" aria-labelledby="masters-money">
        <h2 id="masters-money">{t.moneyTitle}</h2>
        <p>{t.money}</p>
        <ul className="masters-deals">
          {t.deals.map((deal) => <li key={deal}>{deal}</li>)}
        </ul>
      </section>

      <section id="start" aria-labelledby="masters-start">
        <div className="masters-width masters-columns">
          <div>
            <h2 id="masters-start">
              {locale === 'en' ? <>Shall we <span className="masters-nowrap">co-create</span>?</> : 'Сотворим вместе?'}
            </h2>
            <ol className="masters-steps">
              {t.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>
          <div>
            <CareForm locale={locale} t={form} fixed={{ topic, pageUrl: shellUrl(locale, 'masters') }} />
            <p className="masters-form-note">{t.formNote}</p>
          </div>
        </div>
      </section>
    </main>
  )
}
