import { Button } from "@/components/ui/button";
import { useWallet, NETWORKS } from "@/hooks/use-wallet";
import { Badge } from "@/components/ui/badge";
import { Settings, LogOut, Wallet } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export function WalletConnector({
  apiKey,
  setApiKey
}: {
  apiKey: string;
  setApiKey: (key: string) => void;
}) {
  const { account, network, isConnected, isConnecting, connect, disconnect, switchNetwork } = useWallet();

  const shortAddress = account 
    ? `${account.slice(0, 6)}...${account.slice(-4)}`
    : '';

  return (
    <div className="flex items-center gap-4">
      {isConnected ? (
        <div className="flex items-center gap-2">
          <Badge 
            variant="outline" 
            className="cursor-pointer border-primary/50 hover:bg-primary/10 transition-colors py-1.5 px-3"
            onClick={() => switchNetwork(network === 'mainnet' ? 'testnet' : 'mainnet')}
            title="Click to switch network"
          >
            <div className={`w-2 h-2 rounded-full mr-2 ${network === 'mainnet' ? 'bg-primary' : 'bg-chart-2'}`} />
            {NETWORKS[network].name}
          </Badge>
          
          <Badge variant="secondary" className="font-mono text-sm py-1.5 px-3 bg-secondary/80 text-secondary-foreground flex items-center gap-2 border border-border">
            <Wallet className="w-4 h-4 text-primary" />
            {shortAddress}
          </Badge>

          <Button variant="ghost" size="icon" onClick={disconnect} title="Disconnect" className="h-9 w-9">
            <LogOut className="w-4 h-4" />
          </Button>

          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9">
                <Settings className="w-4 h-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 bg-card border-border shadow-xl p-4">
              <div className="grid gap-4">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none text-foreground">Settings</h4>
                  <p className="text-sm text-muted-foreground">
                    Configure your data sources.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apikey">MonadScan API Key</Label>
                  <Input
                    id="apikey"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Your API key"
                    className="font-mono text-xs bg-input/50"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Get a free API key at <a href="https://monadscan.com/myapikey" target="_blank" rel="noreferrer" className="text-primary hover:underline">monadscan.com</a>
                  </p>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      ) : (
        <Button onClick={connect} disabled={isConnecting} className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium">
          {isConnecting ? "Connecting..." : "Connect Wallet"}
        </Button>
      )}
    </div>
  );
}
