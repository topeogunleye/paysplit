import { toast } from 'sonner'
import { useNavigate } from 'react-router'
import { errorMessage } from '@/api/client'
import { useRunNow } from '@/api/hooks'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { formatMoney } from '@/lib/money'

/** Manual "Run Now". The server guards against double allocation; we just confirm intent. */
export function RunNowDialog({ open, onOpenChange, balance }: { open: boolean; onOpenChange: (o: boolean) => void; balance: number }) {
  const run = useRunNow()
  const navigate = useNavigate()
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      tone="primary"
      title="Run your split now?"
      description={`Your active rules will run in priority order on your current balance of ${formatMoney(balance)}. Rules that don’t fit are skipped.`}
      confirmLabel="Run split"
      loading={run.isPending}
      onConfirm={async () => {
        try {
          const res = await run.mutateAsync()
          onOpenChange(false)
          const skipped = res.skipped?.length ?? 0
          toast.success(skipped ? `Split ran. ${skipped} rule${skipped > 1 ? 's were' : ' was'} skipped.` : 'Split ran successfully.', {
            action: { label: 'View details', onClick: () => navigate(`/split-runs/${res.id}`) },
          })
        } catch (err) {
          onOpenChange(false)
          toast.error(errorMessage(err))
        }
      }}
    />
  )
}
