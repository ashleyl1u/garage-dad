import { ui } from '../lib/ui'

export default function Settings() {
  return (
    <div className="space-y-5">
      <section className="space-y-3">
        <h2 className={ui.sectionTitle}>Backup</h2>
        <p className={ui.muted}>Backup export is coming next.</p>
      </section>
    </div>
  )
}
