// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract ResumeVerification is Ownable {
    struct Verification {
        bool isVerified;
        address verifierAddress;
        uint256 timestamp;
    }

    mapping(address => string) public verifiers;

    mapping(bytes32 => mapping(address => Verification)) public resumeVerifications;

    event ResumeVerified(
        bytes32 indexed resumeHash,
        address indexed candidate,
        address indexed verifier
    );

    // Constructor to set the initial owner
    constructor() Ownable(msg.sender) {
        // The contract deployer becomes the initial owner.
    }

    modifier onlyVerifier() {
        require(bytes(verifiers[msg.sender]).length > 0, "Not a registered verifier");
        _;
    }

    function addVerifier(address _verifierAddress, string memory _verifierName) public onlyOwner {
        verifiers[_verifierAddress] = _verifierName;
    }

    function verifyResume(bytes32 _resumeHash, address _candidate) public onlyVerifier {
        require(!resumeVerifications[_resumeHash][_candidate].isVerified, "Resume already verified");

        resumeVerifications[_resumeHash][_candidate] = Verification({
            isVerified: true,
            verifierAddress: msg.sender,
            timestamp: block.timestamp
        });

        emit ResumeVerified(_resumeHash, _candidate, msg.sender);
    }

    function getVerificationStatus(bytes32 _resumeHash, address _candidate) public view returns (bool, address, uint256) {
        Verification memory verification = resumeVerifications[_resumeHash][_candidate];
        return (verification.isVerified, verification.verifierAddress, verification.timestamp);
    }
}