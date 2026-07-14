// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title AnnualReportFee
/// @notice Paywall contract for the Monad Wallet Dashboard's annual report feature.
///         Deploy this once per network (testnet first, then mainnet). It does not
///         compute or store report contents -- Monad has no on-chain way to read a
///         wallet's historical transaction list. Its only job is to:
///           1. Charge a fixed 1 MON fee for a given (wallet, year) pair.
///           2. Forward that fee to the configured recipient wallet immediately.
///           3. Record that the *caller's own* wallet has paid for that year, so the
///              frontend can gate the organized report view with an on-chain check
///              instead of trusting client-side state alone.
///         The actual report (categorized transactions, gas totals, holdings, etc.)
///         is assembled client-side from MonadScan + RPC data once `hasAccess`
///         returns true for the connected wallet and requested year.
contract AnnualReportFee {
    /// @notice Wallet that receives every report fee.
    address public immutable feeRecipient;

    /// @notice Fixed fee required to unlock one wallet-year of report data.
    uint256 public constant REPORT_FEE = 1 ether; // 1 MON (18 decimals, same as ETH)

    /// @dev user => year => paid
    mapping(address => mapping(uint256 => bool)) private _paid;
    /// @dev user => year => timestamp of payment
    mapping(address => mapping(uint256 => uint256)) private _paidAt;

    event ReportGenerated(
        address indexed user,
        uint256 indexed year,
        uint256 fee,
        uint256 timestamp
    );

    error IncorrectFee(uint256 sent, uint256 required);
    error NotSelf(address caller, address user);
    error TransferFailed();
    error InvalidRecipient();

    constructor(address _feeRecipient) {
        if (_feeRecipient == address(0)) revert InvalidRecipient();
        feeRecipient = _feeRecipient;
    }

    /// @notice Pay the fixed 1 MON fee to unlock the organized annual report for
    ///         `year`. `user` must equal `msg.sender` -- nobody can pay to unlock
    ///         (or read) another wallet's report. Idempotent: paying again for a
    ///         year that is already unlocked is allowed but not required.
    /// @param user The wallet the report is for. Must be msg.sender.
    /// @param year The calendar year the report covers (e.g. 2026).
    function generateReport(address user, uint256 year) external payable {
        if (user != msg.sender) revert NotSelf(msg.sender, user);
        if (msg.value != REPORT_FEE) revert IncorrectFee(msg.value, REPORT_FEE);

        _paid[msg.sender][year] = true;
        _paidAt[msg.sender][year] = block.timestamp;

        (bool sent, ) = feeRecipient.call{value: msg.value}("");
        if (!sent) revert TransferFailed();

        emit ReportGenerated(msg.sender, year, msg.value, block.timestamp);
    }

    /// @notice Whether `user` has paid for `year`'s report. The frontend must only
    ///         ever call this with the *connected* wallet's own address.
    function hasAccess(address user, uint256 year) external view returns (bool) {
        return _paid[user][year];
    }

    /// @notice Timestamp `user` paid for `year`, or 0 if unpaid.
    function getPaidAt(address user, uint256 year) external view returns (uint256) {
        return _paidAt[user][year];
    }
}
