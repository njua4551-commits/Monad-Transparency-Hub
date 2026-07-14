import { useTransactions, useTokenTransactions, useNftTransactions } from "@/hooks/use-monadscan";
import { useWallet } from "@/hooks/use-wallet";
import { formatEther } from "ethers";
import { useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

export function AnnualReportDashboard({
  apiKey,
  unlockedYears
}: {
  apiKey: string;
  unlockedYears: number[];
}) {
  const { account, isConnected } = useWallet();
  const { data: txList } = useTransactions(apiKey);
  const { data: tokenTx } = useTokenTransactions(apiKey);
  const { data: nftTx } = useNftTransactions(apiKey);

  const reportRef = useRef<HTMLDivElement>(null);

  // Group by year and identify years with activity
  const activeYears = useMemo(() => {
    if (!txList) return [];
    const years = new Set<number>();
    txList.forEach((tx: any) => {
      years.add(new Date(parseInt(tx.timeStamp) * 1000).getFullYear());
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [txList]);

  const [selectedYear, setSelectedYear] = useState<string>(
    activeYears.length > 0 ? activeYears[0].toString() : new Date().getFullYear().toString()
  );

  const isUnlocked = unlockedYears.includes(parseInt(selectedYear));

  const stats = useMemo(() => {
    if (!txList || !isUnlocked) return null;
    
    const year = parseInt(selectedYear);
    const startOfYear = new Date(year, 0, 1).getTime() / 1000;
    const endOfYear = new Date(year + 1, 0, 1).getTime() / 1000;

    const yearTxs = txList.filter((tx: any) => {
      const ts = parseInt(tx.timeStamp);
      return ts >= startOfYear && ts < endOfYear;
    });

    let totalGas = 0;
    let totalSent = 0;
    let totalReceived = 0;
    let approvalsCount = 0;
    let contractInteractions = 0;

    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      name: new Date(year, i, 1).toLocaleString('default', { month: 'short' }),
      income: 0,
      expense: 0
    }));

    yearTxs.forEach((tx: any) => {
      const gas = parseFloat(formatEther(BigInt(tx.gasUsed) * BigInt(tx.gasPrice)));
      totalGas += gas;
      
      const val = parseFloat(formatEther(tx.value));
      const monthIdx = new Date(parseInt(tx.timeStamp) * 1000).getMonth();

      if (tx.from.toLowerCase() === account?.toLowerCase()) {
        totalSent += val;
        monthlyData[monthIdx].expense += val;
      } else {
        totalReceived += val;
        monthlyData[monthIdx].income += val;
      }

      if (tx.input && tx.input !== '0x') {
        contractInteractions++;
        // 0x095ea7b3 is approve
        if (tx.input.startsWith('0x095ea7b3')) {
          approvalsCount++;
        }
      }
    });

    const yearTokens = (tokenTx || []).filter((tx: any) => {
      const ts = parseInt(tx.timeStamp);
      return ts >= startOfYear && ts < endOfYear;
    });

    const yearNfts = (nftTx || []).filter((tx: any) => {
      const ts = parseInt(tx.timeStamp);
      return ts >= startOfYear && ts < endOfYear;
    });

    return {
      totalTxs: yearTxs.length,
      totalGas,
      totalSent,
      totalReceived,
      approvalsCount,
      contractInteractions,
      tokenTransfers: yearTokens.length,
      nftTransfers: yearNfts.length,
      simpleTransfers: yearTxs.length - contractInteractions,
      otherContracts: contractInteractions - approvalsCount,
      monthlyData
    };
  }, [txList, tokenTx, nftTx, selectedYear, isUnlocked, account]);

  const exportExcel = () => {
    if (!stats) return;
    
    const summaryData = [
      ["Metric", "Value"],
      ["Year", selectedYear],
      ["Total Transactions", stats.totalTxs],
      ["Total Received (MON)", stats.totalReceived.toFixed(4)],
      ["Total Sent (MON)", stats.totalSent.toFixed(4)],
      ["Total Gas Spent (MON)", stats.totalGas.toFixed(6)],
      ["Token Transfers", stats.tokenTransfers],
      ["NFT Transfers", stats.nftTransfers],
      ["Contract Interactions", stats.contractInteractions],
      ["Token Approvals", stats.approvalsCount],
    ];

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Summary");

    const monthlyWs = XLSX.utils.json_to_sheet(stats.monthlyData);
    XLSX.utils.book_append_sheet(wb, monthlyWs, "Monthly Data");

    const categoriesWs = XLSX.utils.aoa_to_sheet([
      ["Category", "Transaction Count", "Explanation"],
      ["Transfers", stats.simpleTransfers, "Simple peer-to-peer sending or receiving of native MON."],
      ["Approvals", stats.approvalsCount, "Authorizing smart contracts to spend your tokens."],
      ["Other Contracts", stats.otherContracts, "DeFi interactions, mints, and other complex smart contract calls."],
    ]);
    XLSX.utils.book_append_sheet(wb, categoriesWs, "Categories");

    XLSX.writeFile(wb, `monad_report_${selectedYear}.xlsx`);
  };

  const exportPDF = async () => {
    if (!stats || !reportRef.current) return;
    
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFont("helvetica");
    doc.setFontSize(20);
    doc.text(`Monad Wallet Activity Report - ${selectedYear}`, 14, 22);
    
    doc.setFontSize(10);
    doc.text(`Address: ${account}`, 14, 30);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 35);

    autoTable(doc, {
      startY: 45,
      head: [['Metric', 'Value']],
      body: [
        ['Total Transactions', stats.totalTxs.toString()],
        ['Total Received (MON)', stats.totalReceived.toFixed(4)],
        ['Total Sent (MON)', stats.totalSent.toFixed(4)],
        ['Total Gas Spent (MON)', stats.totalGas.toFixed(6)],
        ['Token Approvals', stats.approvalsCount.toString()],
      ],
      theme: 'grid',
      styles: { fontSize: 10, cellPadding: 5 },
      headStyles: { fillColor: [131, 110, 249] } // Monad Purple
    });

    try {
      const chartsEl = reportRef.current.querySelector('.charts-container') as HTMLElement;
      if (chartsEl) {
        const canvas = await html2canvas(chartsEl, { 
          scale: 2,
          backgroundColor: '#0a0a0a'
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.9);
        const yPos = (doc as any).lastAutoTable.finalY + 15;
        doc.addImage(imgData, 'JPEG', 14, yPos, 180, (180 * canvas.height) / canvas.width);
      }
    } catch (e) {
      console.error("Failed to capture charts for PDF", e);
    }

    doc.save(`monad_report_${selectedYear}.pdf`);
  };

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-dashed border-border rounded-lg bg-card/50">
        <h3 className="text-lg font-medium">Connect Wallet</h3>
      </div>
    );
  }

  if (activeYears.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border border-border rounded-lg bg-card">
        <p className="text-muted-foreground">No transaction history found to generate reports.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-card p-4 rounded-lg border border-border shadow-sm">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-muted-foreground">Select Year</label>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[180px] bg-background border-border font-mono">
              <SelectValue placeholder="Year" />
            </SelectTrigger>
            <SelectContent>
              {activeYears.map(year => (
                <SelectItem key={year} value={year.toString()} className="font-mono">
                  {year} {unlockedYears.includes(year) && '✓'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isUnlocked && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportExcel} className="border-border hover:bg-muted text-foreground">
              <Download className="w-4 h-4 mr-2" /> Excel
            </Button>
            <Button variant="outline" size="sm" onClick={exportPDF} className="border-border hover:bg-muted text-foreground">
              <Download className="w-4 h-4 mr-2" /> PDF
            </Button>
          </div>
        )}
      </div>

      {!isUnlocked ? (
        <Card className="border-dashed border-border bg-card/50">
          <CardContent className="flex flex-col items-center justify-center h-80 space-y-4">
            <LockKeyhole className="w-12 h-12 text-muted-foreground opacity-50" />
            <div className="text-center">
              <h3 className="text-xl font-bold mb-2">Report Locked</h3>
              <p className="text-muted-foreground max-w-md">
                You haven't purchased the {selectedYear} annual report yet. Go to the Contract tab to unlock it.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : stats ? (
        <div ref={reportRef} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="Transactions" value={stats.totalTxs} />
            <StatCard title="Gas Spent (MON)" value={stats.totalGas.toFixed(6)} />
            <StatCard title="Total Received" value={stats.totalReceived.toFixed(4)} />
            <StatCard title="Total Sent" value={stats.totalSent.toFixed(4)} />
          </div>

          <div className="charts-container grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Income vs Expense (MON)</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.monthlyData}>
                    <XAxis dataKey="name" stroke="#666" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#666" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => val.toFixed(1)} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', borderColor: '#333', borderRadius: '8px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Bar dataKey="income" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} name="Income" />
                    <Bar dataKey="expense" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} name="Expense" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">Activity Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Simple Transfers', value: stats.simpleTransfers },
                        { name: 'Token Approvals', value: stats.approvalsCount },
                        { name: 'Other Contracts', value: stats.otherContracts },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      <Cell fill="hsl(var(--chart-1))" />
                      <Cell fill="hsl(var(--chart-2))" />
                      <Cell fill="hsl(var(--chart-3))" />
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', borderColor: '#333', borderRadius: '8px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs mt-2 text-muted-foreground">
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-chart-1"></div> Transfers</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-chart-2"></div> Approvals</div>
                  <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-chart-3"></div> Contracts</div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="w-1/4">Category</TableHead>
                  <TableHead className="w-1/6">Transaction Count</TableHead>
                  <TableHead>Explanation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="border-border hover:bg-muted/30">
                  <TableCell className="font-medium">Transfers</TableCell>
                  <TableCell className="font-mono">{stats.simpleTransfers}</TableCell>
                  <TableCell className="text-muted-foreground">Simple peer-to-peer sending or receiving of native MON.</TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-muted/30">
                  <TableCell className="font-medium">Approvals</TableCell>
                  <TableCell className="font-mono">{stats.approvalsCount}</TableCell>
                  <TableCell className="text-muted-foreground">Authorizing smart contracts to spend your tokens securely.</TableCell>
                </TableRow>
                <TableRow className="border-border hover:bg-muted/30">
                  <TableCell className="font-medium">Other Contracts</TableCell>
                  <TableCell className="font-mono">{stats.otherContracts}</TableCell>
                  <TableCell className="text-muted-foreground">DeFi interactions, token swaps, mints, and other complex smart contract calls.</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </Card>
          
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Staking Estimate</CardTitle>
              <CardDescription className="text-xs text-muted-foreground/70">
                Note: Monad currently lacks a dedicated staking indexer. This is an approximation based on outgoing contract calls.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-muted/20 border border-border rounded-md font-mono text-sm text-muted-foreground text-center">
                Estimated staked assets data not fully determinable via basic Explorer API.
                Detailed trace indexing required for accurate staking yield.
              </div>
            </CardContent>
          </Card>

        </div>
      ) : null}
    </div>
  );
}

function StatCard({ title, value }: { title: string, value: string | number }) {
  return (
    <Card className="bg-card border-border shadow-sm">
      <CardContent className="p-6">
        <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
        <p className="text-2xl font-bold font-mono">{value}</p>
      </CardContent>
    </Card>
  );
}
