import { useState } from 'react'
import { toast } from 'sonner'
import { useNavigate } from 'react-router'
import { errorMessage } from '@/api/client'
import { useSimulateCredit } from '@/api/hooks'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/Field'
import { MoneyField } from '@/components/ui/MoneyField'
import { Alert } from '@/components/ui/States'
import { formatMoney, koboToInput, groupDigits, parseNairaToKobo } from '@/lib/money'

export const SIMULATION_ENABLED = import.meta.env.VITE_ENABLE_SANDBOX_TOOLS !== 'false'

/** Sandbox-only: fake an employer salary payment to watch the split run end to end. */
export function SimulateCreditDialog({ open, onOpenChange, defaultAmount }: { open: boolean; onOpenChange: (o: boolean) => void; defaultAmount?: number | null }) {
  const [amount, setAmount] = useState(groupDigits(koboToInput(defaultAmount ?? 60000000)))
  const [sender, setSender] = useState('Acme Ltd')
  const [error, setError] = useState<string | null>(null)
  const sim = useSimulateCredit()
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const kobo = parseNairaToKobo(amount)
    if (!kobo || kobo < 100) return setError('Enter an amount of at least ₦1.00')
    setError(null)
    try {
      const res = await sim.mutateAsync({ amount: kobo, senderName: sender.trim() || undefined, narration: 'Salary (sandbox simulation)' })
      onOpenChange(false)
      if (res.splitRun) {
        toast.success(`${formatMoney(kobo)} received and split automatically.`, {
          action: { label: 'View split', onClick: () => navigate(`/split-runs/${res.splitRun!.id}`) },
        })
      } else toast.success(`${formatMoney(kobo)} received. It was below half your expected salary, so it wasn’t split automatically.`)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Simulate a salary payment"
      description="Sandbox only. No real money moves."
      footer={<>
        <Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button type="submit" form="simulate-form" loading={sim.isPending}>Send test salary</Button>
      </>}
    >
      <form id="simulate-form" noValidate onSubmit={submit} className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <MoneyField label="Amount" value={amount} onChange={setAmount} hint="At least half your expected salary triggers the automatic split." />
        <TextField label="From (employer name)" value={sender} onChange={(e) => setSender(e.target.value)} maxLength={60} />
      </form>
    </Dialog>
  )
}
