---
name: Monad network config
description: Chain IDs, RPC URLs, explorer URLs, and MonadScan API base URLs for Monad testnet/mainnet — needed for any Monad wallet/dapp integration.
---

Monad is EVM-equivalent; standard wallet/tooling (ethers, viem, wagmi, Hardhat, Foundry) works unchanged.

| | Monad Testnet | Monad Mainnet |
|---|---|---|
| Chain ID | 10143 (0x279f) | 143 (0x8f) |
| RPC URL | https://testnet-rpc.monad.xyz | https://rpc.monad.xyz |
| Explorer (MonadScan) | https://testnet.monadscan.com | https://monadscan.com |
| MonadScan API base | https://api-testnet.monadscan.com/api | https://api.monadscan.com/api |
| Currency | MON (18 decimals) | MON (18 decimals) |

MonadScan is an Etherscan-family explorer (classic Etherscan REST API shape:
`?module=account&action=txlist|tokentx|tokennfttx&address=...&apikey=...`).
Requires a free API key from https://monadscan.com/myapikey, rate limit 5 req/s.

**Why this matters:** Monad has no way for a smart contract to read a wallet's
own historical transactions — any "categorized transaction report" feature must
be computed off-chain (client- or server-side) from an indexer/explorer API, with
the contract only handling payment gating/access control, not data computation.

**How to apply:** any Monad dapp needing wallet connect, chain switching
(`wallet_addEthereumChain`/`wallet_switchEthereumChain`), or transaction/NFT/token
history should use these exact values rather than re-deriving them via search.
