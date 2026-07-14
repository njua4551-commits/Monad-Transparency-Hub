import { WalletProvider } from "@/hooks/use-wallet";
import { WalletConnector } from "@/components/WalletConnector";
import { TransactionViewer } from "@/components/TransactionViewer";
import { ContractExecutor } from "@/components/ContractExecutor";
import { AnnualReportDashboard } from "@/components/AnnualReportDashboard";
import { NFTTokenViewer } from "@/components/NFTTokenViewer";
import { useLocalStorage } from "@/hooks/use-local-storage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { ShieldCheck } from "lucide-react";

const queryClient = new QueryClient();

function Dashboard() {
  const [apiKey, setApiKey] = useLocalStorage<string>("monadscan_api_key", "");
  const [contractAddress, setContractAddress] = useLocalStorage<string>("monad_report_contract", "");
  const [unlockedYears, setUnlockedYears] = useLocalStorage<number[]>("monad_unlocked_years", []);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-none tracking-tight">Monad Audit</h1>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-mono">Transparency Tool</p>
            </div>
          </div>

          <WalletConnector apiKey={apiKey} setApiKey={setApiKey} />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        <Tabs defaultValue="transactions" className="w-full">
          <TabsList className="grid w-full grid-cols-4 max-w-2xl mb-8 bg-muted/50 p-1 border border-border">
            <TabsTrigger value="transactions" className="data-[state=active]:bg-card data-[state=active]:text-primary font-medium">
              Transactions
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-card data-[state=active]:text-primary font-medium">
              Annual Reports
            </TabsTrigger>
            <TabsTrigger value="holdings" className="data-[state=active]:bg-card data-[state=active]:text-primary font-medium">
              Holdings
            </TabsTrigger>
            <TabsTrigger value="contract" className="data-[state=active]:bg-card data-[state=active]:text-primary font-medium">
              Contract
            </TabsTrigger>
          </TabsList>

          <div className="animate-in fade-in duration-300 slide-in-from-bottom-2">
            <TabsContent value="transactions" className="mt-0">
              <div className="mb-6">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Transaction Ledger</h2>
                <p className="text-muted-foreground text-sm max-w-3xl">
                  A raw, unfiltered view of your on-chain activity. Data is sourced directly from MonadScan using your API key.
                </p>
              </div>
              <TransactionViewer apiKey={apiKey} />
            </TabsContent>

            <TabsContent value="reports" className="mt-0">
              <div className="mb-6">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Annual Reports</h2>
                <p className="text-muted-foreground text-sm max-w-3xl">
                  Comprehensive end-of-year summaries for your on-chain activity. Unlock years via the Contract tab to view and export full audit reports.
                </p>
              </div>
              <AnnualReportDashboard apiKey={apiKey} unlockedYears={unlockedYears} />
            </TabsContent>

            <TabsContent value="holdings" className="mt-0">
              <div className="mb-6">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Asset Holdings</h2>
                <p className="text-muted-foreground text-sm max-w-3xl">
                  Current ERC-20 tokens and NFT collections tracked to your address.
                </p>
              </div>
              <NFTTokenViewer apiKey={apiKey} />
            </TabsContent>

            <TabsContent value="contract" className="mt-0">
              <div className="mb-6">
                <h2 className="text-2xl font-bold tracking-tight mb-2">Smart Contract Gate</h2>
                <p className="text-muted-foreground text-sm max-w-3xl">
                  Deploy or link your fee contract to unlock premium reporting features per year.
                </p>
              </div>
              <ContractExecutor 
                contractAddress={contractAddress} 
                setContractAddress={setContractAddress}
                unlockedYears={unlockedYears}
                setUnlockedYears={setUnlockedYears}
              />
            </TabsContent>
          </div>
        </Tabs>

      </main>
      
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WalletProvider>
        <Dashboard />
        <Toaster />
      </WalletProvider>
    </QueryClientProvider>
  );
}

export default App;
