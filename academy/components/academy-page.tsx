import { shellPath } from '../lib/paths'
import { getDictionary, type Locale } from '../lib/dictionaries'
import { courseUrl, getCourses } from '../lib/registry'
import { DragonOrnament } from './dragon-ornament'

interface Props { locale: Locale }

const SECTION_HEADING: React.CSSProperties = {
  color: 'var(--text-primary)', fontSize: 'var(--text-xl)', marginBottom: '1.5rem',
}
const DISPLAY: React.CSSProperties = {
  fontFamily: 'var(--font-display), Georgia, serif', fontWeight: 400, margin: 0,
}
const SHELL: React.CSSProperties = { maxWidth: '1240px', margin: '0 auto' }

export function AcademyPage({ locale }: Props) {
  const t = getDictionary(locale).academy
  // The practice link below replaces the coming-soon registry entry.
  const courses = getCourses(locale).filter((c) => c.slug !== 'living-practice')
  const practice = t.practiceCard
  const trainersHref = shellPath(locale, 'trainers')
  const charterHref = shellPath(locale, 'rules')

  return (
    <div style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <style>{`
        @media (max-width: 900px) {
          .w-pad { padding-left: 22px !important; padding-right: 22px !important; }
          .w-2col, .w-hero-grid, .w-faq { grid-template-columns: 1fr !important; }
          .w-row { grid-template-columns: 1fr !important; gap: 12px !important; }
          .w-rules { padding: 36px 26px 40px !important; gap: 24px !important; }
          .w-header { position: static !important; gap: 16px !important; flex-wrap: wrap; }
          .w-hero-grid { gap: 28px !important; }
        }
      `}</style>

      {/* ── ШАПКА: якоря + дверь входа ─────────────────────────────── */}
      <header
        className="w-pad w-header"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '32px',
          padding: '22px 40px', borderBottom: '1px solid var(--border-color)',
          position: 'sticky', top: 0, background: 'var(--bg-primary)', zIndex: 20,
        }}
      >
        <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1.25rem', fontSize: '14px' }}>
          <a className="a-nav-link" href="#manifest">{t.nav.manifest}</a>
          <a className="a-nav-link" href="#inside">{t.nav.inside}</a>
          <a className="a-nav-link" href="#courses">{t.nav.courses}</a>
          <a className="a-nav-link" href="#faq">{t.nav.faq}</a>
        </nav>
        <a className="a-btn-dark" href={courseUrl('tochka-sborki', locale)}>
          {t.nav.cta}
        </a>
      </header>

      {/* ── ИМЯ ШКОЛЫ + ДРАКОН + ВХОД ──────────────────────────────── */}
      <section className="w-pad a-invert a-dawn-hero" style={{ padding: 'clamp(3.5rem, 9vw, 6.5rem) 40px' }}>
        <div style={SHELL}>
          <h1 style={{
            ...DISPLAY,
            fontSize: 'clamp(34px, 4.7vw, 74px)', lineHeight: 1.1, letterSpacing: '-0.015em', maxWidth: '15ch',
          }}>
            {t.fullName}
          </h1>

          <DragonOrnament width={600} opacity={0.62} style={{ margin: '52px auto 0' }} />

          <div className="w-hero-grid" style={{
            display: 'grid', gridTemplateColumns: 'minmax(0,1.15fr) minmax(0,0.85fr)',
            gap: '72px', marginTop: '56px', alignItems: 'start',
          }}>
            <p style={{ margin: 0, fontSize: '21px', lineHeight: 1.62, textWrap: 'pretty' }}>
              {t.positioning[0]}
            </p>
            <div style={{
              borderLeft: '2px solid var(--dawn-yellow)', paddingLeft: '28px',
              display: 'flex', flexDirection: 'column', gap: '22px', alignItems: 'flex-start',
            }}>
              <p style={{ margin: 0, fontSize: '17px', lineHeight: 1.6, color: 'var(--text-on-invert-soft)' }}>{t.gate}</p>
              <a className="a-btn-light" href={courseUrl('tochka-sborki', locale)}>
                {t.gateCta}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── МАНИФЕСТ: тёмная врезка, голос владельца целиком ────────── */}
      <section id="manifest" className="w-pad a-invert" style={{ background: 'var(--dawn-violet)', padding: 'clamp(3.5rem, 9vw, 6.5rem) 40px' }}>
        <div className="w-2col" style={{
          ...SHELL, display: 'grid', gridTemplateColumns: 'minmax(0,0.72fr) minmax(0,1.28fr)',
          gap: '80px', alignItems: 'start',
        }}>
          <div>
            <p style={{ ...DISPLAY, fontSize: 'clamp(26px, 2.6vw, 38px)', lineHeight: 1.24, letterSpacing: '-0.02em' }}>
              {t.manifestPull}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', maxWidth: '66ch' }}>
            {t.positioning.slice(1).map((p, i) => (
              <p key={i} style={{
                margin: 0,
                fontSize: i === 0 ? '22px' : '18px',
                lineHeight: i === 0 ? 1.58 : 1.68,
                color: i === 0 ? 'var(--text-on-invert)' : 'var(--text-on-invert-soft)',
                textWrap: 'pretty',
              }}>
                {p}
              </p>
            ))}
          </div>
        </div>
      </section>

      <div className="a-dawn-horizon" aria-hidden="true" />

      {/* ── ЧТО ВНУТРИ / ЭТОГО ЗДЕСЬ НЕТ ───────────────────────────── */}
      <section id="inside" className="w-pad" style={{ ...SHELL, padding: '104px 40px' }}>
        <h2 style={{ ...DISPLAY, marginBottom: '60px', fontSize: 'clamp(28px, 3.4vw, 50px)', lineHeight: 1.16, maxWidth: '18ch' }}>
          {t.inside.heading}
        </h2>
        <div className="w-2col" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div>
            <h3 style={SECTION_HEADING}>{t.inside.inLabel}</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {t.inside.items.map((item, i) => (
                <li key={item} style={{
                  fontSize: '19px', lineHeight: 1.5,
                  paddingBottom: i === t.inside.items.length - 1 ? 0 : '20px',
                  borderBottom: i === t.inside.items.length - 1 ? undefined : '1px solid var(--border-soft)',
                }}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 style={SECTION_HEADING}>{t.inside.outLabel}</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '20px', color: 'var(--text-muted)' }}>
              {t.inside.excluded.map((item, i) => (
                <li key={item} style={{
                  fontSize: '19px', lineHeight: 1.5,
                  paddingBottom: i === t.inside.excluded.length - 1 ? 0 : '20px',
                  borderBottom: i === t.inside.excluded.length - 1 ? undefined : '1px solid var(--border-soft)',
                }}>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ── ДЛЯ КОГО ───────────────────────────── */}
      <section id="who" className="w-pad" style={{ ...SHELL, padding: '0 40px 104px' }}>
        <h2 style={SECTION_HEADING}>{t.forWhoLabel}</h2>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {t.forWho.map((w, i) => (
            <div
              key={w.title}
              className="w-row"
              style={{
                display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.15fr)',
                gap: '32px', padding: '34px 0', alignItems: 'start',
                borderTop: '1px solid var(--border-color)',
                borderBottom: i === t.forWho.length - 1 ? '1px solid var(--border-color)' : undefined,
              }}
            >
              <h3 style={{ margin: 0, fontSize: '24px', fontWeight: 400, lineHeight: 1.3 }}>{w.title}</h3>
              <p style={{ margin: 0, fontSize: '18px', lineHeight: 1.62, color: 'var(--text-secondary)', textWrap: 'pretty' }}>
                {w.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ── КУРСЫ: двери школы ─────────────────────────────────────── */}
      <section id="courses" className="w-pad" style={{ ...SHELL, padding: '0 40px 104px' }}>
        <h2 style={SECTION_HEADING}>{t.coursesLabel}</h2>
        <ul className="a-list">
          {courses.map((c) => (
            <li key={c.slug}>
              <h3>
                {c.status === 'live'
                  ? <a className="a-link" href={c.url} target="_blank" rel="noopener noreferrer">{c.name}</a>
                  : c.name}
              </h3>
              <p>{c.tagline}{c.status !== 'live' && <> · {t.comingSoon}</>}</p>
            </li>
          ))}
          <li>
            <h3><a className="a-link" href={practice.href}>{practice.name}</a></h3>
            <p>{practice.tagline}</p>
          </li>
          <li>
            <h3><a className="a-link" href={trainersHref}>{t.trainersCard.name}</a></h3>
            <p>{t.trainersCard.tagline}</p>
          </li>
        </ul>
      </section>

      {/* ── ПРАВИЛА ДОМА: полоса ───────────────────────────────────── */}
      <section id="rules" className="w-pad" style={{ ...SHELL, padding: '0 40px 104px' }}>
        <div className="w-2col w-rules" style={{
          background: 'var(--bg-band)', padding: '56px 56px 60px', display: 'grid',
          gridTemplateColumns: 'minmax(0,0.72fr) minmax(0,1.28fr)', gap: '64px', alignItems: 'center',
        }}>
          <h2 style={SECTION_HEADING}>{t.charterSectionLabel}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '26px', alignItems: 'flex-start' }}>
            <p style={{ margin: 0, fontSize: '24px', lineHeight: 1.5, textWrap: 'pretty', maxWidth: '58ch' }}>
              {t.charterBridge}
            </p>
            <a className="a-link" href={charterHref} style={{ fontSize: '16px' }}>{t.charterLabel}</a>
          </div>
        </div>
      </section>

      {/* ── СООБЩЕСТВО: чат академии (intake LMS#13) ───────────────── */}
      {t.community.url && (
        <section id="community" className="w-pad" style={{ ...SHELL, padding: '0 40px 104px' }}>
          <div className="w-2col" style={{
            display: 'grid', gridTemplateColumns: 'minmax(0,0.72fr) minmax(0,1.28fr)', gap: '64px', alignItems: 'center',
            borderTop: '1px solid var(--border-color)', paddingTop: '48px',
          }}>
            <h2 style={SECTION_HEADING}>{t.community.label}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '26px', alignItems: 'flex-start' }}>
              <p style={{ margin: 0, fontSize: '20px', lineHeight: 1.55, textWrap: 'pretty', maxWidth: '58ch' }}>
                {t.community.body}
              </p>
              <a className="a-link" href={t.community.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: '16px' }}>{t.community.linkLabel}</a>
            </div>
          </div>
        </section>
      )}

      {/* ── ВОПРОСЫ ────────────────────────────────────────────────── */}
      <section id="faq" className="w-pad" style={{ ...SHELL, padding: '0 40px 104px' }}>
        <h2 style={SECTION_HEADING}>{t.faqLabel}</h2>
        <dl className="w-faq" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px 56px', margin: 0 }}>
          {t.faq.map((item) => (
            <div key={item.q} style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
              <dt style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 500, lineHeight: 1.3 }}>{item.q}</dt>
              <dd style={{ margin: 0, fontSize: '17px', lineHeight: 1.65, color: 'var(--text-secondary)', textWrap: 'pretty' }}>{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── ДРАКОН-СТРАЖ У ВЫХОДА ──────────────────────────────────── */}
      <div className="w-pad" style={{ ...SHELL, padding: '0 40px 64px' }}>
        <DragonOrnament width={380} opacity={0.35} flip />
      </div>

      {/* ── ФУТЕР ──────────────────────────────────────────────────── */}
      <footer className="w-pad a-invert" style={{ background: 'var(--bg-invert)', color: 'var(--text-on-invert)', padding: '72px 40px 52px' }}>
        <div className="w-2col" style={{ ...SHELL, display: 'grid', gridTemplateColumns: 'minmax(0,1.2fr) minmax(0,1fr)', gap: '64px', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '44ch' }}>
            <div style={{ ...DISPLAY, fontSize: '23px', lineHeight: 1.34 }}>
              {t.fullName}
            </div>
            <p style={{ margin: 0, fontSize: '16px', lineHeight: 1.6, color: 'var(--text-on-invert-soft)' }}>{t.footer.tagline}</p>
          </div>
          <div>
            <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: '1rem' }}>{t.footer.linksLabel}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 32px', fontSize: '16px' }}>
              {t.footer.links.map((l) => (
                <a key={l.href} className="a-link" href={l.href}>{l.label}</a>
              ))}
            </div>
          </div>
        </div>
        <div style={{ ...SHELL, marginTop: '52px', paddingTop: '24px', borderTop: '1px solid var(--border-invert)', fontSize: '13px', letterSpacing: '0.06em', color: 'var(--text-on-invert-faint)' }}>
          {t.footer.rights}
        </div>
      </footer>
    </div>
  )
}
