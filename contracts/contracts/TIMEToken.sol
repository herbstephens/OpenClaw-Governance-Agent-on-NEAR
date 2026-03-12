// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TIMEToken
 * @notice TIME Protocol — human work denominated in time.
 *         1 TIME/day birthright for every verified human.
 *         Up to 23 additional TIME/day earned through labor.
 *         Max 24 TIME/day (1 per hour of a human day).
 *
 *         Human ↔ Human transfers: always tax-free.
 *         Corporate/entity payers: auto-route a commons fee (future).
 *
 *         Moving TIME from incumbents = voting.
 */
contract TIMEToken is ERC20, Ownable {
    // 1 TIME = 1e18 wei (standard ERC-20 decimals)
    uint256 public constant BIRTHRIGHT_PER_DAY = 1e18;       // 1 TIME
    uint256 public constant MAX_EARN_PER_DAY   = 23e18;      // 23 TIME
    uint256 public constant MAX_PER_DAY        = 24e18;      // 24 TIME

    // Last claim timestamp per address
    mapping(address => uint256) public lastClaim;

    // Verified humans (set by owner / World ID verifier in production)
    mapping(address => bool) public isVerifiedHuman;

    // Governance contract address (can burn TIME for votes)
    address public governanceContract;

    event BirthrightClaimed(address indexed human, uint256 amount, uint256 day);
    event HumanVerified(address indexed human);
    event GovernanceContractSet(address indexed governance);

    constructor() ERC20("TIME", "TIME") Ownable(msg.sender) {}

    // ─── Human Verification ────────────────────────────────────────────────

    /**
     * @notice Verify a human address (owner-only; use World ID / Self Protocol in prod).
     */
    function verifyHuman(address human) external onlyOwner {
        isVerifiedHuman[human] = true;
        emit HumanVerified(human);
    }

    function verifyHumans(address[] calldata humans) external onlyOwner {
        for (uint256 i = 0; i < humans.length; i++) {
            isVerifiedHuman[humans[i]] = true;
            emit HumanVerified(humans[i]);
        }
    }

    // ─── Birthright Claim ──────────────────────────────────────────────────

    /**
     * @notice Claim 1 TIME birthright. One claim per calendar day per human.
     *         In production: gated by World ID nullifier / Self Protocol.
     */
    function claimBirthright() external {
        require(isVerifiedHuman[msg.sender], "TIME: not a verified human");

        uint256 today = block.timestamp / 1 days;
        uint256 lastDay = lastClaim[msg.sender] / 1 days;

        require(today > lastDay, "TIME: already claimed today");

        lastClaim[msg.sender] = block.timestamp;
        _mint(msg.sender, BIRTHRIGHT_PER_DAY);

        emit BirthrightClaimed(msg.sender, BIRTHRIGHT_PER_DAY, today);
    }

    /**
     * @notice Owner can airdrop TIME for demo / hackathon testing.
     */
    function airdrop(address[] calldata recipients, uint256 amount) external onlyOwner {
        for (uint256 i = 0; i < recipients.length; i++) {
            _mint(recipients[i], amount);
        }
    }

    // ─── Governance Integration ────────────────────────────────────────────

    function setGovernanceContract(address _governance) external onlyOwner {
        governanceContract = _governance;
        emit GovernanceContractSet(_governance);
    }

    /**
     * @notice Governance contract can burn TIME when a user casts a vote-stake.
     */
    function burnForVote(address voter, uint256 amount) external {
        require(msg.sender == governanceContract, "TIME: only governance");
        _burn(voter, amount);
    }

    // ─── View Helpers ──────────────────────────────────────────────────────

    function canClaimToday(address human) external view returns (bool) {
        uint256 today = block.timestamp / 1 days;
        uint256 lastDay = lastClaim[human] / 1 days;
        return today > lastDay && isVerifiedHuman[human];
    }

    function secondsUntilNextClaim(address human) external view returns (uint256) {
        uint256 nextMidnight = ((block.timestamp / 1 days) + 1) * 1 days;
        if (block.timestamp >= nextMidnight) return 0;
        return nextMidnight - block.timestamp;
    }
}
