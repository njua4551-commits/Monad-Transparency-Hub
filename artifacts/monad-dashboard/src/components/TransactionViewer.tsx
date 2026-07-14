import { useWallet, NETWORKS } from "@/hooks/use-wallet";
import { useTransactions, MonadScanTx } from "@/hooks/use-monadscan";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatEther } from "ethers";
import { ExternalLink, Activity, ArrowDownLeft, ArrowUpRight } from "lucide-react";

export function TransactionViewer({ apiKey }: { apiKey: string }) {
  const { isConnected, account, network } = useWallet();
  const { data: txList, isLoading, error } = useTransactions(apiKey);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-border rounded-lg bg-card/50">
        <Activity className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-lg font-medium">No Wallet Connected</h3>
        <p className="text-sm text-muted-foreground mt-1">Connect your wallet to view transactions.</p>
      </div>
    );
  }

  if (!apiKey) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-border rounded-lg bg-card/50">
        <Activity className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-lg font-medium">API Key Required</h3>
        <p className="text-sm text-muted-foreground mt-1 text-center max-w-sm">
          Set your MonadScan API key in settings to fetch your transactions.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 bg-muted/50 animate-pulse rounded-md" />
        <div className="h-64 bg-card/50 animate-pulse rounded-md border border-border" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md text-destructive">
        Error fetching transactions: {(error as Error).message}
      </div>
    );
  }

  if (!txList || !Array.isArray(txList) || txList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-border rounded-lg bg-card">
        <p className="text-muted-foreground">No transactions found for this address.</p>
      </div>
    );
  }

  const explorerBase = NETWORKS[network].explorer;

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow className="border-border hover:bg-transparent">
            <TableHead>Type</TableHead>
            <TableHead>Tx Hash</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Value ({NETWORKS[network].currency})</TableHead>
            <TableHead>Gas Spent</TableHead>
            <TableHead className="text-right">Link</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {txList.slice(0, 100).map((tx: MonadScanTx) => {
            const isOutgoing = tx.from.toLowerCase() === account?.toLowerCase();
            const valueFormat = parseFloat(formatEther(tx.value));
            const gasFormat = parseFloat(formatEther(BigInt(tx.gasUsed) * BigInt(tx.gasPrice)));
            
            return (
              <TableRow key={tx.hash} className="border-border hover:bg-muted/30 transition-colors">
                <TableCell>
                  {isOutgoing ? (
                    <Badge variant="outline" className="text-chart-2 border-chart-2/30 bg-chart-2/5">
                      <ArrowUpRight className="w-3 h-3 mr-1" />
                      Out
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-chart-1 border-chart-1/30 bg-chart-1/5">
                      <ArrowDownLeft className="w-3 h-3 mr-1" />
                      In
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">
                  {tx.hash.slice(0, 8)}...{tx.hash.slice(-6)}
                </TableCell>
                <TableCell className="text-sm">
                  {new Date(parseInt(tx.timeStamp) * 1000).toLocaleDateString()}
                </TableCell>
                <TableCell className={`text-sm font-medium ${valueFormat > 0 ? (isOutgoing ? 'text-chart-2' : 'text-chart-1') : 'text-muted-foreground'}`}>
                  {valueFormat > 0 ? `${isOutgoing ? '-' : '+'}${valueFormat.toFixed(4)}` : '0.0000'}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {gasFormat.toFixed(6)}
                </TableCell>
                <TableCell className="text-right">
                  <a 
                    href={`${explorerBase}/tx/${tx.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center p-2 hover:bg-muted rounded-md text-muted-foreground hover:text-primary transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {txList.length > 100 && (
        <div className="p-3 text-center text-xs text-muted-foreground bg-muted/20 border-t border-border">
          Showing last 100 transactions
        </div>
      )}
    </div>
  );
}
