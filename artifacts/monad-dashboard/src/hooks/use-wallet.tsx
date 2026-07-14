import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { ethers, BrowserProvider } from 'ethers';

export type Network = 'testnet' | 'mainnet';

export interface NetworkConfig {
  chainId: number;
  hexChainId: string;
  name: string;
  currency: string;
  rpc: string;
  explorer: string;
  apiBase: string;
}

export const NETWORKS: Record<Network, NetworkConfig> = {
  testnet: {
    chainId: 10143,
    hexChainId: '0x279f',
    name: 'Monad Testnet',
    currency: 'MON',
    rpc: 'https://testnet-rpc.monad.xyz',
    explorer: 'https://testnet.monadscan.com',
    apiBase: 'https://api-testnet.monadscan.com/api'
  },
  mainnet: {
    chainId: 143,
    hexChainId: '0x8f',
    name: 'Monad Mainnet',
    currency: 'MON',
    rpc: 'https://rpc.monad.xyz',
    explorer: 'https://monadscan.com',
    apiBase: 'https://api.monadscan.com/api'
  }
};

interface WalletContextType {
  account: string | null;
  network: Network;
  isConnected: boolean;
  isConnecting: boolean;
  provider: BrowserProvider | null;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: (network: Network) => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<string | null>(null);
  const [network, setNetwork] = useState<Network>('testnet');
  const [isConnecting, setIsConnecting] = useState(false);
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [error, setError] = useState<string | null>(null);

  const switchNetwork = useCallback(async (targetNetwork: Network) => {
    if (!window.ethereum) {
      setError('No wallet detected');
      return;
    }

    const config = NETWORKS[targetNetwork];
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: config.hexChainId }]
      });
      setNetwork(targetNetwork);
    } catch (switchError: any) {
      // This error code indicates that the chain has not been added to MetaMask.
      if (switchError.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: config.hexChainId,
                chainName: config.name,
                nativeCurrency: {
                  name: config.currency,
                  symbol: config.currency,
                  decimals: 18
                },
                rpcUrls: [config.rpc],
                blockExplorerUrls: [config.explorer]
              }
            ]
          });
          setNetwork(targetNetwork);
        } catch (addError: any) {
          setError(addError.message || 'Failed to add network');
        }
      } else {
        setError(switchError.message || 'Failed to switch network');
      }
    }
  }, []);

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      setError('Please install a Web3 wallet (e.g. MetaMask)');
      return;
    }
    
    setIsConnecting(true);
    setError(null);
    try {
      const browserProvider = new BrowserProvider(window.ethereum);
      setProvider(browserProvider);
      
      const accounts = await browserProvider.send('eth_requestAccounts', []);
      if (accounts && accounts.length > 0) {
        setAccount(accounts[0]);
      }
      
      const networkState = await browserProvider.getNetwork();
      const chainIdNum = Number(networkState.chainId);
      
      if (chainIdNum === NETWORKS.mainnet.chainId) {
        setNetwork('mainnet');
      } else if (chainIdNum === NETWORKS.testnet.chainId) {
        setNetwork('testnet');
      } else {
        // Default to testnet and request switch
        await switchNetwork('testnet');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to connect wallet');
    } finally {
      setIsConnecting(false);
    }
  }, [switchNetwork]);

  const disconnect = useCallback(() => {
    setAccount(null);
    setProvider(null);
  }, []);

  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
        } else {
          disconnect();
        }
      };

      const handleChainChanged = (chainId: string) => {
        const numChainId = parseInt(chainId, 16);
        if (numChainId === NETWORKS.mainnet.chainId) {
          setNetwork('mainnet');
        } else if (numChainId === NETWORKS.testnet.chainId) {
          setNetwork('testnet');
        } else {
          // Unsupported chain connected, prompt back to testnet?
          // Or just leave it as is and let the user click switch network.
        }
        // Force reload provider to ensure it picks up the chain change properly
        setProvider(new BrowserProvider(window.ethereum));
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, [disconnect]);

  return (
    <WalletContext.Provider
      value={{
        account,
        network,
        isConnected: !!account,
        isConnecting,
        provider,
        error,
        connect,
        disconnect,
        switchNetwork
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}
