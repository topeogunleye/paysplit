# Demo video script (≈4 minutes)

The automated Playwright script [scripts/record-demo.cjs](../scripts/record-demo.cjs) records this entire walkthrough against `https://paysplit-web.vercel.app` (or a local build via `DEMO_BASE_URL=http://localhost:4173`) and outputs [demo/paysplit-demo.mp4](../demo/paysplit-demo.mp4).

```bash
npm run demo:record
```

| Time | Screen | Say / do |
|---|---|---|
| 0:00 | Landing (`/`) | Dark hero banner (*"We automate salary partitions that ignite financial clarity."*), highlight cards, tilted dashboard preview -> click **Login**. |
| 0:12 | Auth modals (`/login` -> `/signup`) | Click **Sign in** empty to show accessible inline validation & auto-focus -> click **Create One** -> details -> email 6-digit OTP -> password checklist -> **Welcome** radial modal -> **Continue to KYC**. |
| 0:50 | KYC (`/kyc`) | Country + phone -> Nigeria **BVN** `22222222222` (Dojah sandbox) -> biometric selfie camera (**Open camera** -> **Take shot**) -> **Identity Approved** radial screen -> **Continue to Dashboard**. |
| 1:25 | Dashboard & Settings (`/` -> `/settings?tab=salary`) | Walk the dark hero banner, stacked notification card, KPI cards, and setup banner -> **Finish Setup** -> enter Employer (`Talent Nation`), Monthly Salary (`600,000`), Payday (`28th`) -> **Save salary details**. |
| 1:50 | Destinations -> Wallets (`/destinations`) | Click top nav **Destination** -> **Create Wallet** (*Emergency fund*, target `1,500,000`) -> **Save & create split rule** -> `10%` percentage rule with live salary preview -> **Activate split rule**. |
| 2:15 | Over-allocation check | Create second wallet (*House rent*) -> attempt fixed `₦700,000` rule -> blocked client-side before any API request -> adjust to `₦200,000` -> **Activate split rule**. |
| 2:35 | Beneficiaries (`/destinations`) | Switch Segmented toggle to **Beneficiary** -> **Add beneficiary** -> search `"access"`, enter `1234567890` -> account name auto-resolves on the 10th digit -> add `₦100,000` rule -> inspect **Split Rules** allocation bar. |
| 3:00 | Payday (`/` -> `/split-runs/:id`) | Return to **Dashboard** -> **Simulate salary** (`₦600,000`) -> toast *"split automatically"* -> **View split** run movements -> scroll Dashboard Cash Flow bar & Partition donut charts. |
| 3:25 | Transactions (`/transactions`) | Top nav **Transactions** -> filter **Beneficiary** -> click row to open **Transaction Details** receipt modal with settlement reference & export actions. |
| 3:40 | Wallet detail (`/wallets/:id`) | Open *Emergency fund* -> 4 KPI cards, target progress bar, linked rule -> **Move** `₦10,000` back to salary account. |
| 3:55 | Notifications, Profile & Mobile (`/notifications`, `/settings`, `/rules`) | Bell icon unread feed -> Header Account popover (**Account Number** copy, **View Profile**, **Admin portal**) -> keyboard `Tab` focus rings -> `390×800` phone width with bottom capsule nav & **Open menu** drawer. |
| 4:10 | Admin Portal (`/admin/login`) | Sign out via Account popover -> showcase the isolated **PaySplit Admin Console** sign-in portal before closing. |
