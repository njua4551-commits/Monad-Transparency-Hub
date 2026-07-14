# AnnualReportFee contract

This is the paywall contract behind the "Generate Annual Report (1 MON)" button.
It only handles payment + access control — it does not (and cannot) compute the
report contents on-chain, because Solidity has no way to read a wallet's past
transaction history. The dashboard reads that history from MonadScan's API and
the RPC directly, then unlocks the organized view once this contract confirms
the connected wallet paid for the requested year.

## What it does

- `generateReport(address user, uint256 year)` — payable. Requires `user == msg.sender`
  and `msg.value == 1 MON`. Forwards the fee to `feeRecipient` and marks
  `(msg.sender, year)` as paid.
- `hasAccess(address user, uint256 year)` — view. Returns whether that wallet paid
  for that year. The frontend only ever checks the connected wallet's own address.
- `getPaidAt(address user, uint256 year)` — view. Timestamp of payment, or 0.
- `feeRecipient` — immutable, set once at deploy time. This is where every 1 MON
  fee goes.

## Deploying it yourself

You'll need a wallet with a small amount of MON for gas, on whichever network
you're deploying to.

**Network details:**

| | Monad Testnet | Monad Mainnet |
|---|---|---|
| Chain ID | 10143 | 143 |
| RPC URL | https://testnet-rpc.monad.xyz | https://rpc.monad.xyz |
| Explorer | https://testnet.monadscan.com | https://monadscan.com |
| Currency | MON | MON |

**Recommended path — Remix (no local setup needed):**

1. Open [Remix](https://remix.ethereum.org) and create a new file, paste in
   `AnnualReportFee.sol`.
2. Compile with Solidity `0.8.24` or newer.
3. In the "Deploy & Run Transactions" tab, set environment to "Injected Provider"
   (MetaMask), and switch MetaMask to Monad Testnet (add it first if needed —
   see https://docs.monad.xyz/guides/add-monad-to-wallet).
4. In the constructor field, paste the wallet address that should receive report
   fees.
5. Click Deploy and confirm in your wallet.
6. Copy the deployed contract address and paste it into the dashboard's
   **Contract** tab (Contract address field) — it's stored locally in your
   browser, nothing is hardcoded.

**Alternative — Hardhat/Foundry:** works the same as any EVM chain; just point
the network config at the RPC URL and chain ID above. Monad is fully EVM
equivalent, so standard tooling (ethers, viem, Hardhat, Foundry) works unchanged.

## Moving from testnet to mainnet

When you're ready to go live:

1. Repeat the deployment steps above against Monad Mainnet (chain ID 143, RPC
   `https://rpc.monad.xyz`) with real MON for gas.
2. Paste the new mainnet contract address into the dashboard while the network
   switch (in Wallet settings) is set to Mainnet — testnet and mainnet contract
   addresses are stored separately, so switching networks won't overwrite the
   other one.
3. Double check `feeRecipient` in the deployed contract (view it on MonadScan)
   matches the wallet you intend to receive fees in — it's immutable, so a wrong
   address means redeploying.
