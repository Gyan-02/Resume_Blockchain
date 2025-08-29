// --- IMPORTANT SETUP ---
const contractAddress = "YOUR_DEPLOYED_CONTRACT_ADDRESS";
const contractABI = [ /* PASTE YOUR NEW ABI HERE */ ];
// --- END SETUP ---

let provider, signer, contract, currentUser, contractOwner;

// UI Elements
const connectButton = document.getElementById('connectButton');
const ownerPanel = document.getElementById('ownerPanel');
const addVerifierButton = document.getElementById('addVerifierButton');
const verifyButton = document.getElementById('verifyButton');
const revokeButton = document.getElementById('revokeButton');
const checkButton = document.getElementById('checkButton');
const statusDiv = document.getElementById('status');
const toast = document.getElementById('toast');

// File Inputs
const resumeFileVerify = document.getElementById('resumeFileVerify');
const resumeFileRevoke = document.getElementById('resumeFileRevoke');
const resumeFileCheck = document.getElementById('resumeFileCheck');


const showToast = (message, type = 'success') => {
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => { toast.className = 'toast'; }, 3000);
};

const toggleSpinner = (button, show) => {
    const span = button.querySelector('span');
    if (show) {
        span.classList.add('hidden');
        const spinner = document.createElement('div');
        spinner.className = 'spinner';
        button.prepend(spinner);
        button.disabled = true;
    } else {
        span.classList.remove('hidden');
        button.querySelector('.spinner').remove();
        button.disabled = false;
    }
};

const getFileHash = (file) => {
    return new Promise((resolve, reject) => {
        if (!file) {
            reject("No file selected.");
            return;
        }
        const reader = new FileReader();
        reader.onload = (event) => {
            const binary = event.target.result;
            const hash = CryptoJS.SHA256(CryptoJS.lib.WordArray.create(binary)).toString();
            resolve('0x' + hash);
        };
        reader.onerror = (error) => reject(error);
        reader.readAsArrayBuffer(file);
    });
};

const connectWallet = async () => {
    if (typeof window.ethereum === 'undefined') {
        return showToast('MetaMask is not installed!', 'error');
    }
    try {
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        provider = new ethers.providers.Web3Provider(window.ethereum);
        signer = provider.getSigner();
        contract = new ethers.Contract(contractAddress, contractABI, signer);
        currentUser = await signer.getAddress();
        contractOwner = await contract.owner();

        connectButton.querySelector('span').textContent = `Connected: ${currentUser.substring(0, 6)}...${currentUser.substring(38)}`;
        showToast('Wallet connected successfully!');
        
        if (currentUser.toLowerCase() === contractOwner.toLowerCase()) {
            ownerPanel.classList.remove('hidden');
        } else {
            ownerPanel.classList.add('hidden');
        }

    } catch (error) {
        console.error("Connection failed:", error);
        showToast('Wallet connection failed.', 'error');
    }
};

const handleTransaction = async (button, transactionPromise, successMessage) => {
    toggleSpinner(button, true);
    statusDiv.textContent = 'Sending transaction...';
    try {
        const tx = await transactionPromise;
        statusDiv.textContent = 'Waiting for confirmation...';
        await tx.wait();
        showToast(successMessage);
        statusDiv.textContent = successMessage;
    } catch (error) {
        const errorMessage = error.reason || error.message;
        console.error("Transaction failed:", errorMessage);
        showToast(`Error: ${errorMessage}`, 'error');
        statusDiv.textContent = `Error: ${errorMessage}`;
    } finally {
        toggleSpinner(button, false);
    }
};

addVerifierButton.addEventListener('click', async () => {
    const address = document.getElementById('verifierAddress').value;
    const name = document.getElementById('verifierName').value;
    if (!ethers.utils.isAddress(address) || !name) {
        return showToast('Invalid address or name.', 'error');
    }
    await handleTransaction(
        addVerifierButton,
        contract.addVerifier(address, name),
        'Verifier added successfully!'
    );
});

verifyButton.addEventListener('click', async () => {
    const candidate = document.getElementById('verifyCandidate').value;
    if (!ethers.utils.isAddress(candidate)) {
        return showToast('Invalid candidate address.', 'error');
    }
    try {
        const hash = await getFileHash(resumeFileVerify.files[0]);
        await handleTransaction(
            verifyButton,
            contract.verifyResume(hash, candidate),
            'Resume verified successfully!'
        );
    } catch (error) {
        showToast(error, 'error');
    }
});

revokeButton.addEventListener('click', async () => {
    const candidate = document.getElementById('revokeCandidate').value;
    if (!ethers.utils.isAddress(candidate)) {
        return showToast('Invalid candidate address.', 'error');
    }
    try {
        const hash = await getFileHash(resumeFileRevoke.files[0]);
        await handleTransaction(
            revokeButton,
            contract.revokeVerification(hash, candidate),
            'Verification revoked successfully!'
        );
    } catch (error) {
        showToast(error, 'error');
    }
});

checkButton.addEventListener('click', async () => {
    const candidate = document.getElementById('checkCandidate').value;
    if (!ethers.utils.isAddress(candidate)) {
        return showToast('Invalid candidate address.', 'error');
    }
    toggleSpinner(checkButton, true);
    statusDiv.textContent = 'Checking status...';
    try {
        const hash = await getFileHash(resumeFileCheck.files[0]);
        const [isVerified, verifierAddress, timestamp] = await contract.getVerificationStatus(hash, candidate);
        if (isVerified) {
            statusDiv.innerHTML = `
                <div class="text-left">
                    <strong>Status:</strong> <span class="text-green-400 font-semibold">Verified</span> <br>
                    <strong>Verifier:</strong> <span class="text-gray-300">${verifierAddress}</span> <br>
                    <strong>Date:</strong> <span class="text-gray-300">${new Date(timestamp.toNumber() * 1000).toLocaleString()}</span>
                </div>
            `;
        } else {
            statusDiv.textContent = 'Status: Not Verified';
        }
    } catch (error) {
        const errorMessage = error.reason || error.message || error;
        console.error("Check failed:", errorMessage);
        showToast(`Error: ${errorMessage}`, 'error');
        statusDiv.textContent = `Error: ${errorMessage}`;
    } finally {
        toggleSpinner(checkButton, false);
    }
});

connectButton.addEventListener('click', connectWallet);
