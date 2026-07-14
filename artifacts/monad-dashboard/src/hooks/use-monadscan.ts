import { useQuery } from '@tanstack/react-query';
import { useWallet, NETWORKS } from './use-wallet';

export interface MonadScanTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  nonce: string;
  blockHash: string;
  transactionIndex: string;
  from: string;
  to: string;
  value: string;
  gas: string;
  gasPrice: string;
  isError: string;
  txreceipt_status: string;
  input: string;
  contractAddress: string;
  cumulativeGasUsed: string;
  gasUsed: string;
  confirmations: string;
  methodId: string;
  functionName: string;
}

export interface MonadScanTokenTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  nonce: string;
  blockHash: string;
  from: string;
  contractAddress: string;
  to: string;
  value: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
  transactionIndex: string;
  gas: string;
  gasPrice: string;
  gasUsed: string;
  cumulativeGasUsed: string;
  input: string;
  confirmations: string;
}

export interface MonadScanNftTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  nonce: string;
  blockHash: string;
  from: string;
  contractAddress: string;
  to: string;
  tokenID: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
  transactionIndex: string;
  gas: string;
  gasPrice: string;
  gasUsed: string;
  cumulativeGasUsed: string;
  input: string;
  confirmations: string;
}

async function fetchMonadScan(apiBase: string, params: Record<string, string>) {
  const url = new URL(apiBase);
  Object.entries(params).forEach(([k, v]) => url.searchParams.append(k, v));
  
  const res = await fetch(url.toString());
  const data = await res.json();
  
  if (data.status === '0' && data.message !== 'No transactions found') {
    throw new Error(data.result || data.message || 'API Error');
  }
  
  return data.result || [];
}

export function useTransactions(apiKey: string) {
  const { account, network } = useWallet();
  const apiBase = NETWORKS[network].apiBase;

  return useQuery({
    queryKey: ['txlist', account, network, apiKey],
    queryFn: () => fetchMonadScan(apiBase, {
      module: 'account',
      action: 'txlist',
      address: account!,
      startblock: '0',
      endblock: '99999999',
      sort: 'desc',
      apikey: apiKey
    }),
    enabled: !!account && !!apiKey,
    staleTime: 60000
  });
}

export function useTokenTransactions(apiKey: string) {
  const { account, network } = useWallet();
  const apiBase = NETWORKS[network].apiBase;

  return useQuery({
    queryKey: ['tokentx', account, network, apiKey],
    queryFn: () => fetchMonadScan(apiBase, {
      module: 'account',
      action: 'tokentx',
      address: account!,
      startblock: '0',
      endblock: '99999999',
      sort: 'desc',
      apikey: apiKey
    }),
    enabled: !!account && !!apiKey,
    staleTime: 60000
  });
}

export function useNftTransactions(apiKey: string) {
  const { account, network } = useWallet();
  const apiBase = NETWORKS[network].apiBase;

  return useQuery({
    queryKey: ['tokennfttx', account, network, apiKey],
    queryFn: () => fetchMonadScan(apiBase, {
      module: 'account',
      action: 'tokennfttx',
      address: account!,
      startblock: '0',
      endblock: '99999999',
      sort: 'desc',
      apikey: apiKey
    }),
    enabled: !!account && !!apiKey,
    staleTime: 60000
  });
}
