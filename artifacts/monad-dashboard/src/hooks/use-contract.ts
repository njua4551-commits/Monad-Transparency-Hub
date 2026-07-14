import { useState, useCallback } from 'react';
import { useWallet } from './use-wallet';
import { Contract, ethers, parseEther } from 'ethers';

const ABI = [
  "function generateReport(address user, uint256 year) external payable",
  "function hasAccess(address user, uint256 year) view returns (bool)",
  "function getPaidAt(address user, uint256 year) view returns (uint256)",
  "function REPORT_FEE() view returns (uint256)",
  "function feeRecipient() view returns (address)",
  "event ReportGenerated(address indexed user, uint256 indexed year, uint256 fee, uint256 timestamp)"
];

export function useAnnualReportContract(contractAddress: string) {
  const { provider, account } = useWallet();
  const [isPending, setIsPending] = useState(false);

  const checkAccess = useCallback(async (year: number): Promise<boolean> => {
    if (!provider || !account || !contractAddress || contractAddress.trim() === '') return false;
    try {
      const contract = new Contract(contractAddress, ABI, provider);
      return await contract.hasAccess(account, year);
    } catch (err) {
      console.warn("Failed to check access:", err);
      return false;
    }
  }, [provider, account, contractAddress]);

  const generateReport = useCallback(async (year: number) => {
    if (!provider || !account || !contractAddress) {
      throw new Error("Missing wallet provider, account, or contract address");
    }
    setIsPending(true);
    try {
      const signer = await provider.getSigner();
      const contract = new Contract(contractAddress, ABI, signer);
      
      const tx = await contract.generateReport(account, year, {
        value: parseEther("1")
      });
      
      const receipt = await tx.wait();
      return receipt;
    } finally {
      setIsPending(false);
    }
  }, [provider, account, contractAddress]);

  return {
    checkAccess,
    generateReport,
    isPending
  };
}
