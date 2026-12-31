export interface SourceFunnelRow {
  source: string | null
  registered: number
  started: number
  moduleOne: number
  completed: number
  other?: true
}

export function SourceFunnel({ courses }: { courses: Record<string, SourceFunnelRow[]> }) {
  if (Object.keys(courses).length === 0) return null

  return (
    <section style={{ marginBottom: '2rem' }}>
      <h2 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '.75rem' }}>Воронка по источнику входа</h2>
      {Object.entries(courses).map(([course, rows]) => (
        <div key={course} style={{ marginBottom: '1.25rem', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.85rem' }}>
            <caption style={{ textAlign: 'left', fontSize: '.95rem', fontWeight: 700, marginBottom: '.4rem' }}>
              {course}
            </caption>
            <thead>
              <tr style={{ textAlign: 'left', color: 'var(--text-secondary)' }}>
                {['Источник', 'Регистрации', 'Начали', 'Завершили модуль 1', 'Завершили курс'].map(label => (
                  <th key={label} scope="col" style={{ padding: '6px 8px' }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.other ? 'other' : row.source === null ? 'empty' : `source:${row.source}`}
                  style={{ borderTop: '1px solid var(--border-color)' }}>
                  <th scope="row" style={{ padding: '6px 8px', textAlign: 'left', overflowWrap: 'anywhere' }}>
                    {row.other ? 'Прочие' : row.source ?? 'Без источника'}
                  </th>
                  <td style={{ padding: '6px 8px' }}>{row.registered}</td>
                  <td style={{ padding: '6px 8px' }}>{row.started}</td>
                  <td style={{ padding: '6px 8px' }}>{row.moduleOne}</td>
                  <td style={{ padding: '6px 8px' }}>{row.completed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  )
}
