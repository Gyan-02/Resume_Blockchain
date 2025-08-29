import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

const ResumeVerificationModule = buildModule("ResumeVerificationModule", (m) => {
  const resumeVerification = m.contract("ResumeVerification", []);

  return { resumeVerification };
});

export default ResumeVerificationModule;