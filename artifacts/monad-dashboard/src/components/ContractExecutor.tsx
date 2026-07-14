import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWallet } from "@/hooks/use-wallet";
import { useAnnualReportContract } from "@/hooks/use-contract";
import { useToast } from "@/hooks/use-toast";
import { FileText, Loader2, ShieldCheck, FileKey2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";

export function ContractExecutor({
  contractAddress,
  setContractAddress,
  unlockedYears,
  setUnlockedYears
}: {
  contractAddress: string;
  setContractAddress: (addr: string) => void;
  unlockedYears: number[];
  setUnlockedYears: (years: number[]) => void;
}) {
  const { isConnected } = useWallet();
  const { generateReport, isPending } = useAnnualReportContract(contractAddress);
  const { toast } = useToast();
  
  const currentYear = new Date().getFullYear();
  const availableYears = [currentYear - 1, currentYear]; // E.g. 2023, 2024
  
  const [selectedYear, setSelectedYear] = useState<number>(currentYear - 1);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-border rounded-lg bg-card/50">
        <FileKey2 className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
        <h3 className="text-lg font-medium">Connect Wallet to Access Reports</h3>
      </div>
    );
  }

  const handleGenerate = async () => {
    try {
      await generateReport(selectedYear);
      setUnlockedYears([...unlockedYears, selectedYear]);
      toast({
        title: "Report Unlocked",
        description: `Successfully unlocked annual report for ${selectedYear}.`,
        variant: "default",
      });
    } catch (err: any) {
      console.error(err);
      toast({
        title: "Transaction Failed",
        description: err.shortMessage || err.message || "Failed to interact with contract.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Card className="bg-card border-border shadow-md">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-primary" />
            Contract Configuration
          </CardTitle>
          <CardDescription>
            Enter the address of your deployed AnnualReport fee contract.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="contract-address">Contract Address</Label>
            <Input
              id="contract-address"
              value={contractAddress}
              onChange={(e) => setContractAddress(e.target.value)}
              placeholder="0x..."
              className="font-mono bg-input/50 border-border"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border shadow-md">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Generate Annual Report
          </CardTitle>
          <CardDescription>
            Audit your on-chain activity and generate a downloadable statement.
            The fee is fixed at 1 MON.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          <div className="grid grid-cols-2 gap-4">
            {availableYears.map(year => {
              const isUnlocked = unlockedYears.includes(year);
              return (
                <div 
                  key={year}
                  onClick={() => !isUnlocked && setSelectedYear(year)}
                  className={`
                    p-4 rounded-lg border-2 transition-all cursor-pointer relative
                    ${isUnlocked 
                      ? 'border-primary/50 bg-primary/5 cursor-default' 
                      : selectedYear === year 
                        ? 'border-primary bg-primary/10' 
                        : 'border-border bg-card hover:border-primary/50'}
                  `}
                >
                  {isUnlocked && (
                    <div className="absolute top-2 right-2 text-primary">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                  )}
                  <h4 className="text-xl font-bold font-mono">{year}</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    {isUnlocked ? 'Unlocked' : 'Available for Audit'}
                  </p>
                </div>
              );
            })}
          </div>

        </CardContent>
        <CardFooter className="bg-muted/20 border-t border-border py-4 flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            Fee: <span className="font-mono text-foreground font-medium">1.0 MON</span>
          </div>
          <Button 
            onClick={handleGenerate} 
            disabled={isPending || unlockedYears.includes(selectedYear) || !contractAddress}
            className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium min-w-[150px]"
          >
            {isPending ? (
              <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirming...</>
            ) : unlockedYears.includes(selectedYear) ? (
              "Already Unlocked"
            ) : (
              "Pay & Unlock"
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function SettingsIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
