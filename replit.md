# Monad Wallet Dashboard

A frontend-only dark-theme dashboard for auditing a Monad wallet's on-chain activity and generating paid, categorized annual reports.

## Run & Operate

- `pnpm --filter @workspace/monad-dashboard run dev` — run the dashboard (main artifact)
- `pnpm --filter @workspace/api-server run dev` — run the API server (unused by this app; scaffold default)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- No `DATABASE_URL` / backend required for the dashboard itself.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Dashboard: React + Vite, ethers v6 (wallet + contract calls), recharts (charts), xlsx (Excel export), jspdf + jspdf-autotable + html2canvas (PDF export)
- No backend: all data comes from the user's connected wallet, their own MonadScan API key, and the on-chain fee contract

## Where things live

- `artifacts/monad-dashboard/src` — the dashboard app (WalletConnector, TransactionViewer, ContractExecutor, AnnualReportDashboard, NFTTokenViewer, ReportDownloader)
- `artifacts/monad-dashboard/contracts/AnnualReportFee.sol` — the paywall smart contract source (not yet deployed)
- `artifacts/monad-dashboard/contracts/README.md` — how to deploy it (Remix/Hardhat/Foundry) and move from testnet to mainnet

## Architecture decisions

- **The smart contract only gates payment/access — it does not compute report contents.** Solidity has no way to read a wallet's historical transactions, so `AnnualReportFee.generateReport` just charges 1 MON, forwards it to the fee wallet, and records `(wallet, year)` as paid. The dashboard assembles the actual categorized report client-side from MonadScan API + RPC data once `hasAccess` returns true.
- **No backend, by design.** Transaction/NFT/token data comes from MonadScan's Etherscan-compatible REST API, called directly from the browser with a user-supplied API key stored in localStorage (MonadScan requires a free key, 5 req/s limit). The contract address is also stored in localStorage per network — it isn't hardcoded since the user deploys it themselves.
- **Testnet first, mainnet-ready.** Default network is Monad Testnet (chain ID 10143). Monad Mainnet (chain ID 143) is a toggle away; testnet/mainnet contract addresses are stored separately so switching networks doesn't clobber the other deployment.

## Product

- **Transactions tab (free):** raw income/expenses/NFT/token/gas activity for the connected wallet, each row linking to MonadScan.
- **Contract tab (paid):** shows the 1 MON fee and a "Generate Annual Report" button per year; calls the deployed `AnnualReportFee` contract.
- **Annual Reports tab:** once a year is paid for, shows categorized totals (DeFi, NFT, token transfers, approvals/cancellations), gas spent, holdings, staked-asset estimate, and pie/bar/line charts.
- **Holdings tab:** current token balances (with logos where available) and an NFT gallery.
- **Download:** Excel (structured tables) and PDF (tables + chart snapshots) export once a report is unlocked.

## User preferences

- Fee recipient wallet (receives every 1 MON report fee): `0xbd8ec552345f5b83753cda5fe2472b56a1afbe04`
- Start on Monad Testnet; migrate to Monad Mainnet immediately once testnet trials are done (mainnet config is already wired in, just needs a mainnet contract deployment + address pasted into Settings).

## Gotchas

- The `AnnualReportFee` contract is **not deployed anywhere yet** — the Contract tab will show a locked/empty state until a real address is pasted in. See `artifacts/monad-dashboard/contracts/README.md` to deploy it (agent cannot deploy contracts — no private key access).
- Transactions/Holdings/Reports all require a MonadScan API key pasted into the wallet settings popover (free, from https://monadscan.com/myapikey) — without one, MonadScan calls will fail and the UI shows an explanatory empty state rather than fake data.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
