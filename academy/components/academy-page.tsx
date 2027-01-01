import { getDictionary, type Locale } from '../lib/dictionaries'
import { getMasters } from '../lib/masters'
import { shellPath } from '../lib/paths'
import { getCourses } from '../lib/registry'
import { CircleForm } from './home/circle-form'
import { CircleDate, Today } from './home/dates'

function OpenToday({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).academy
  const courses = getCourses(locale)
  const links = Object.entries(t.descriptions).map(([slug, tagline]) => {
    const course = courses.find((entry) => entry.slug === slug)
    if (!course) throw new Error(`Missing course in registry: ${slug}`)
    return { name: course.name, url: course.url, tagline }
  })
  links.push({ ...t.trainers, url: shellPath(locale, 'trainers') })

  return (
    <section className="home-open">
      <div className="home-width home-section">
        <h2>{t.open}</h2>
        <ul>
          {links.map(({ name, url, tagline }) => (
            <li key={url}>
              <a href={url}><span>{name}:</span> {tagline}</a>
            </li>
          ))}
        </ul>
        <a className="a-link" href={shellPath(locale, 'tools')}>{t.moreTools}</a>
      </div>
    </section>
  )
}

export function AcademyPage({ locale }: { locale: Locale }) {
  const t = getDictionary(locale).academy
  const other = locale === 'en' ? 'ru' : 'en'
  const language = <a href={shellPath(other, '')} lang={other} hrefLang={other}>{t.nav.language}</a>

  return (
    <div className="academy-home" lang={locale}>
      <header className="a-invert">
        <div className="home-width home-header">
          <div className="home-name">{t.fullName}</div>
          <nav>
            <a href="#path">{t.nav.path}</a>
            <a href="#masters">{t.nav.masters}</a>
            <a href="#rules">{t.nav.rules}</a>
            {language}
          </nav>
        </div>
      </header>
      <main>
        <section className="a-invert">
          <div className="home-width home-hero">
            <div>
              <h1>{t.headline}</h1>
              <p>{t.lead}</p>
              <a className="a-btn-light" href="#circle">{t.join}</a>
            </div>
            <div className="home-address">
              <div className="home-orbits" aria-hidden="true" />
              <p>{t.here}</p>
              <ul>
                {t.address.map((line, i) => (
                  <li key={line}>{line}{i < t.address.length - 1 && ','}</li>
                ))}
              </ul>
              <p className="home-today"><Today locale={locale} /></p>
            </div>
          </div>
        </section>

        <ol id="path" className="home-path" aria-label={t.nav.path}>
          {t.path.map(({ title, text }) => (
            <li key={title}>
              <div className="home-width home-pair">
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <section id="circle" className="home-width home-section home-pair">
          <div>
            <h2>{t.circle.title}</h2>
            <p className="home-date"><CircleDate locale={locale} /></p>
            <p>{t.circle.text}</p>
          </div>
          <CircleForm locale={locale} />
        </section>

        <OpenToday locale={locale} />

        <section id="masters">
          <div className="home-width home-section home-pair">
            <div>
              <h2>{t.masters.title}</h2>
              <p>{t.masters.text}</p>
              <a className="a-link" href={shellPath(locale, 'masters')}>{t.masters.link}</a>
            </div>
            <ul className="home-roster">
              {getMasters(locale).map(({ name, craft }) => (
                <li key={craft}><strong>{name}:</strong> {craft}</li>
              ))}
            </ul>
          </div>
        </section>

        <section id="rules" className="a-invert">
          <div className="home-width home-section">
            <h2>{t.nav.rules}</h2>
            <ul className="home-rules">
              {t.rules.map((rule) => <li key={rule}>{rule}</li>)}
            </ul>
            <a className="a-link" href={shellPath(locale, 'rules')}>{t.allRules}</a>
          </div>
        </section>
      </main>
      <footer className="a-invert">
        <div className="home-width home-footer">
          {t.footer.links.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}
          {language}
        </div>
      </footer>
    </div>
  )
}
