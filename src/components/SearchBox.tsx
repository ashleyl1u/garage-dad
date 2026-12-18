import { ui } from '../lib/ui'
import { Search } from './Icons'

/** The rounded client search used on Home and in the new-job flow. */
export default function SearchBox(props: { value: string; onChange: (value: string) => void; autoFocus?: boolean }) {
  return (
    <label className="relative block flex-1">
      <span className="sr-only">Search clients</span>
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-neutral-600">
        <Search />
      </span>
      <input
        type="search"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder="Name, phone, VIN, make or model"
        autoComplete="off"
        autoFocus={props.autoFocus}
        className={ui.search}
      />
    </label>
  )
}
