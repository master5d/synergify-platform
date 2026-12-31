export function QuestionnaireStyles() {
  return (
    <style>{`
        .gf-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr)); gap: 0.9rem; }
        .gf-sections { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(19rem, 100%), 1fr)); gap: 1rem; }
        .gf-q { display: flex; gap: 0.55rem; align-items: flex-start; font-size: var(--text-sm); padding: 0.35rem 0; }
        .gf-route { color: var(--text-secondary); font-size: var(--text-xs); }
        .gf-print-form, .gf-print-safety, .gf-print-wishes { display: none; }
        .gf-print-safety table, .gf-print-wishes table { width: 100%; border-collapse: collapse; font-size: 10pt; }
        .gf-print-safety th, .gf-print-safety td, .gf-print-wishes th, .gf-print-wishes td { border: 1px solid var(--border-color); padding: 4px 6px; text-align: left; vertical-align: top; }
        @media print {
          .gf-screen { display: none !important; }
          body:not([data-gf-print]) .gf-print-form, body[data-gf-print="form"] .gf-print-form { display: block; }
          body[data-gf-print="safety"] .gf-print-safety { display: block; }
          body[data-gf-print="wishes"] .gf-print-wishes { display: block; }
        }
      `}</style>
  )
}
