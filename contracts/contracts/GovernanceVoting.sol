// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

interface ITIMEToken {
    function burnForVote(address voter, uint256 amount) external;
    function balanceOf(address account) external view returns (uint256);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

/**
 * @title GovernanceVoting
 * @notice The Governance Agent's on-chain vote registry.
 *
 *         Core primitive: Moving TIME from incumbents = voting.
 *
 *         Users stake TIME in SUPPORT of or OPPOSITION to named officials.
 *         An official's "governance score" = supportTIME - opposeTIME.
 *         Negative score = majority wants them out.
 *
 *         Officials are identified by a bytes32 ID (keccak256 of their canonical name + jurisdiction).
 *         This makes the contract jurisdiction-agnostic — it works for any
 *         level of government anywhere in the world.
 *
 *         In production: integrate World ID / Self Protocol for Sybil resistance.
 */
contract GovernanceVoting is Ownable {

    ITIMEToken public immutable timeToken;

    // ─── Data Structures ───────────────────────────────────────────────────

    struct Official {
        bytes32 id;
        string name;
        string jurisdiction;  // e.g. "Sintra, Portugal" or "California, USA"
        string role;          // e.g. "Mayor", "Member of Parliament"
        uint256 supportTIME;
        uint256 opposeTIME;
        uint256 totalVoters;
        bool active;
    }

    struct UserStake {
        uint256 supportAmount;
        uint256 opposeAmount;
        uint256 lastVoteTime;
    }

    // ─── State ─────────────────────────────────────────────────────────────

    mapping(bytes32 => Official) public officials;
    bytes32[] public officialIds;

    // voter => officialId => stake
    mapping(address => mapping(bytes32 => UserStake)) public userStakes;

    // jurisdiction hash => list of official IDs
    mapping(bytes32 => bytes32[]) public jurisdictionOfficials;

    // ─── Events ────────────────────────────────────────────────────────────

    event OfficialRegistered(bytes32 indexed id, string name, string jurisdiction, string role);
    event VoteCast(
        address indexed voter,
        bytes32 indexed officialId,
        bool isSupport,
        uint256 timeAmount,
        uint256 newScore
    );
    event OfficialDeactivated(bytes32 indexed id);

    // ─── Constructor ───────────────────────────────────────────────────────

    constructor(address _timeToken) Ownable(msg.sender) {
        timeToken = ITIMEToken(_timeToken);
    }

    // ─── Admin: Register Officials ─────────────────────────────────────────

    function registerOfficial(
        string calldata name,
        string calldata jurisdiction,
        string calldata role
    ) external onlyOwner returns (bytes32) {
        bytes32 id = keccak256(abi.encodePacked(name, jurisdiction, role));
        require(!officials[id].active, "GOVERNANCE: official already registered");

        officials[id] = Official({
            id: id,
            name: name,
            jurisdiction: jurisdiction,
            role: role,
            supportTIME: 0,
            opposeTIME: 0,
            totalVoters: 0,
            active: true
        });

        officialIds.push(id);

        bytes32 jurisHash = keccak256(abi.encodePacked(jurisdiction));
        jurisdictionOfficials[jurisHash].push(id);

        emit OfficialRegistered(id, name, jurisdiction, role);
        return id;
    }

    function registerOfficials(
        string[] calldata names,
        string[] calldata jurisdictions,
        string[] calldata roles
    ) external onlyOwner {
        require(names.length == jurisdictions.length && names.length == roles.length, "GOVERNANCE: length mismatch");
        for (uint256 i = 0; i < names.length; i++) {
            bytes32 id = keccak256(abi.encodePacked(names[i], jurisdictions[i], roles[i]));
            if (!officials[id].active) {
                officials[id] = Official({
                    id: id,
                    name: names[i],
                    jurisdiction: jurisdictions[i],
                    role: roles[i],
                    supportTIME: 0,
                    opposeTIME: 0,
                    totalVoters: 0,
                    active: true
                });
                officialIds.push(id);
                bytes32 jurisHash = keccak256(abi.encodePacked(jurisdictions[i]));
                jurisdictionOfficials[jurisHash].push(id);
                emit OfficialRegistered(id, names[i], jurisdictions[i], roles[i]);
            }
        }
    }

    // ─── Voting ────────────────────────────────────────────────────────────

    /**
     * @notice Stake TIME in support of an official.
     *         TIME is held in the contract (not burned) — allows unstaking.
     * @param officialId The official's bytes32 ID
     * @param amount     Amount of TIME to stake (in wei, 1e18 = 1 TIME)
     */
    function supportOfficial(bytes32 officialId, uint256 amount) external {
        _validateVote(officialId, amount);

        // Transfer TIME from voter to this contract
        require(
            timeToken.transferFrom(msg.sender, address(this), amount),
            "GOVERNANCE: TIME transfer failed"
        );

        Official storage off = officials[officialId];
        UserStake storage stake = userStakes[msg.sender][officialId];

        if (stake.supportAmount == 0 && stake.opposeAmount == 0) {
            off.totalVoters++;
        }

        stake.supportAmount += amount;
        stake.lastVoteTime = block.timestamp;
        off.supportTIME += amount;

        emit VoteCast(msg.sender, officialId, true, amount, _score(off));
    }

    /**
     * @notice Stake TIME in opposition to an official.
     *         Moving TIME FROM an incumbent is the act of voting them out.
     */
    function opposeOfficial(bytes32 officialId, uint256 amount) external {
        _validateVote(officialId, amount);

        require(
            timeToken.transferFrom(msg.sender, address(this), amount),
            "GOVERNANCE: TIME transfer failed"
        );

        Official storage off = officials[officialId];
        UserStake storage stake = userStakes[msg.sender][officialId];

        if (stake.supportAmount == 0 && stake.opposeAmount == 0) {
            off.totalVoters++;
        }

        stake.opposeAmount += amount;
        stake.lastVoteTime = block.timestamp;
        off.opposeTIME += amount;

        emit VoteCast(msg.sender, officialId, false, amount, _score(off));
    }

    // ─── Read Helpers ──────────────────────────────────────────────────────

    function getOfficialScore(bytes32 officialId) external view returns (int256) {
        Official storage off = officials[officialId];
        return int256(off.supportTIME) - int256(off.opposeTIME);
    }

    function getOfficialsByJurisdiction(string calldata jurisdiction)
        external view returns (bytes32[] memory)
    {
        bytes32 jurisHash = keccak256(abi.encodePacked(jurisdiction));
        return jurisdictionOfficials[jurisHash];
    }

    function getAllOfficials() external view returns (Official[] memory) {
        Official[] memory result = new Official[](officialIds.length);
        for (uint256 i = 0; i < officialIds.length; i++) {
            result[i] = officials[officialIds[i]];
        }
        return result;
    }

    function getTotalOfficials() external view returns (uint256) {
        return officialIds.length;
    }

    function getUserStake(address voter, bytes32 officialId)
        external view returns (uint256 support, uint256 oppose)
    {
        UserStake storage s = userStakes[voter][officialId];
        return (s.supportAmount, s.opposeAmount);
    }

    // ─── Internal ──────────────────────────────────────────────────────────

    function _validateVote(bytes32 officialId, uint256 amount) internal view {
        require(officials[officialId].active, "GOVERNANCE: official not found");
        require(amount > 0, "GOVERNANCE: amount must be > 0");
        require(amount <= 24e18, "GOVERNANCE: max 24 TIME per vote");
    }

    function _score(Official storage off) internal view returns (int256) {
        return int256(off.supportTIME) - int256(off.opposeTIME);
    }
}
