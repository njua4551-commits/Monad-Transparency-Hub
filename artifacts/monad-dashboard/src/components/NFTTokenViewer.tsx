import { useTokenTransactions, useNftTransactions } from "@/hooks/use-monadscan";
import { useWallet } from "@/hooks/use-wallet";
import { formatEther } from "ethers";
import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Coins, Image as ImageIcon } from "lucide-react";

export function NFTTokenViewer({ apiKey }: { apiKey: string }) {
  const { account, isConnected } = useWallet();
  const { data: tokenTx, isLoading: tokensLoading } = useTokenTransactions(apiKey);
  const { data: nftTx, isLoading: nftsLoading } = useNftTransactions(apiKey);

  const tokenBalances = useMemo(() => {
    if (!tokenTx || !account) return [];
    
    const balances: Record<string, { symbol: string, name: string, balance: number, decimals: number }> = {};
    
    tokenTx.forEach((tx: any) => {
      const contract = tx.contractAddress.toLowerCase();
      if (!balances[contract]) {
        balances[contract] = {
          symbol: tx.tokenSymbol,
          name: tx.tokenName,
          decimals: parseInt(tx.tokenDecimal) || 18,
          balance: 0
        };
      }
      
      const val = parseFloat(formatEther(tx.value)) * Math.pow(10, 18 - balances[contract].decimals);
      
      if (tx.to.toLowerCase() === account.toLowerCase()) {
        balances[contract].balance += val;
      } else if (tx.from.toLowerCase() === account.toLowerCase()) {
        balances[contract].balance -= val;
      }
    });

    return Object.values(balances).filter(b => b.balance > 0.000001);
  }, [tokenTx, account]);

  const nftHoldings = useMemo(() => {
    if (!nftTx || !account) return [];
    
    // We only see transfers, so track ownership of each tokenId
    const ownership: Record<string, { symbol: string, name: string, isOwned: boolean }> = {};
    
    // Process oldest to newest to find current owner
    [...nftTx].reverse().forEach((tx: any) => {
      const key = `${tx.contractAddress.toLowerCase()}-${tx.tokenID}`;
      
      if (tx.to.toLowerCase() === account.toLowerCase()) {
        ownership[key] = {
          symbol: tx.tokenSymbol,
          name: tx.tokenName,
          isOwned: true
        };
      } else if (tx.from.toLowerCase() === account.toLowerCase()) {
        if (ownership[key]) {
          ownership[key].isOwned = false;
        }
      }
    });

    return Object.entries(ownership)
      .filter(([_, data]) => data.isOwned)
      .map(([key, data]) => {
        const [contract, tokenId] = key.split('-');
        return { contract, tokenId, ...data };
      });
  }, [nftTx, account]);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-border rounded-lg bg-card/50">
        <h3 className="text-lg font-medium">Connect Wallet</h3>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Coins className="w-5 h-5 text-chart-1" />
            ERC-20 Token Balances
          </CardTitle>
        </CardHeader>
        <CardContent>
          {tokensLoading ? (
            <div className="h-32 bg-muted/20 animate-pulse rounded-md" />
          ) : tokenBalances.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No token balances found.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="border-border">
                  <TableHead>Token</TableHead>
                  <TableHead>Symbol</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tokenBalances.map((token, i) => (
                  <TableRow key={i} className="border-border">
                    <TableCell className="font-medium flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-chart-1/20 text-chart-1 flex items-center justify-center font-bold text-xs">
                        {token.symbol.slice(0, 2).toUpperCase()}
                      </div>
                      {token.name}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{token.symbol}</TableCell>
                    <TableCell className="text-right font-mono">{token.balance.toFixed(4)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ImageIcon className="w-5 h-5 text-chart-2" />
            NFT Holdings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {nftsLoading ? (
            <div className="h-32 bg-muted/20 animate-pulse rounded-md" />
          ) : nftHoldings.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No NFTs found.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {nftHoldings.map((nft, i) => (
                <div key={i} className="border border-border rounded-lg p-3 bg-muted/10 hover:bg-muted/30 transition-colors flex flex-col items-center text-center">
                  <div className="w-full aspect-square rounded-md bg-chart-2/10 text-chart-2 flex items-center justify-center mb-3">
                    <ImageIcon className="w-8 h-8 opacity-50" />
                  </div>
                  <p className="font-medium text-sm truncate w-full" title={nft.name || nft.symbol}>{nft.name || nft.symbol || 'Unknown NFT'}</p>
                  <p className="text-xs text-muted-foreground font-mono mt-1 truncate w-full">ID: {nft.tokenId.length > 8 ? `${nft.tokenId.slice(0,6)}...` : nft.tokenId}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
