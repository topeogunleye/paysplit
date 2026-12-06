import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { BeneficiariesSection } from '@/features/beneficiaries/BeneficiariesPage'
import { WalletsSection } from '@/features/wallets/WalletsPage'

export type DestinationsTab = 'wallets' | 'beneficiaries'

export default function DestinationsPage({ defaultTab = 'wallets' }: { defaultTab?: DestinationsTab }) {
  const [params, setParams] = useSearchParams()
  const rawTab = params.get('tab')
  const tab: DestinationsTab =
    rawTab === 'beneficiaries' ? 'beneficiaries' : rawTab === 'wallets' ? 'wallets' : defaultTab

  function setTab(nextTab: DestinationsTab) {
    setParams({ tab: nextTab }, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Destinations"
        breadcrumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Destinations' }]}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Destination type"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'wallets', label: 'Wallets' },
            { value: 'beneficiaries', label: 'Beneficiary' },
          ]}
        />
        <Button onClick={() => setParams({ tab, new: '1' })}>
          <Plus className="size-4" aria-hidden />
          {tab === 'wallets' ? 'Create Wallet' : 'Add beneficiary'}
        </Button>
      </div>

      {tab === 'wallets' ? <WalletsSection /> : <BeneficiariesSection />}
    </>
  )
}
