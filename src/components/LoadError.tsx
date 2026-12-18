import { ui } from '../lib/ui'

/** A failed load: the message and a Try again button. */
export default function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={ui.errorBox} role="alert">
      <p>{message}</p>
      <button type="button" onClick={onRetry} className={`${ui.btnSecondary} mt-2`}>
        Try again
      </button>
    </div>
  )
}
