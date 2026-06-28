const BNB_CHAIN = {
  chainId: "0x38",
  chainName: "BNB Smart Chain Mainnet",
  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
  rpcUrls: ["https://bsc-dataseed.bnbchain.org"],
  blockExplorerUrls: ["https://bscscan.com"]
};

// Set this to the public BNB Chain address that should receive purchases.
const PURCHASE_RECIPIENT = "0x418497b6818E69a0703f5FfF9C175cef97CBa305";

const connectButton = document.querySelector("#connectButton");
const launchButton = document.querySelector("#launchButton");
const launchNote = document.querySelector("#launchNote");
const amountInput = document.querySelector("#bnbAmount");

function bnbToHexWei(value) {
  const normalized = String(value).trim();
  if (!/^\d+(\.\d{1,18})?$/.test(normalized)) throw new Error("Enter a valid BNB amount.");
  const [whole, fraction = ""] = normalized.split(".");
  const wei = BigInt(whole) * 10n ** 18n + BigInt((fraction + "0".repeat(18)).slice(0, 18));
  if (wei <= 0n) throw new Error("The BNB amount must be greater than zero.");
  return `0x${wei.toString(16)}`;
}

function validRecipient(address) {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

function shortAddress(address) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

async function ensureBnbChain(provider) {
  const chainId = await provider.request({ method: "eth_chainId" });
  if (chainId.toLowerCase() === BNB_CHAIN.chainId) return;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BNB_CHAIN.chainId }] });
  } catch (error) {
    if (error.code !== 4902) throw error;
    await provider.request({ method: "wallet_addEthereumChain", params: [BNB_CHAIN] });
  }
}

connectButton.addEventListener("click", async () => {
  if (!window.ethereum) {
    launchNote.textContent = "No EVM wallet detected. Install MetaMask or another BNB Chain compatible wallet.";
    return;
  }
  try {
    connectButton.textContent = "Connecting…";
    await ensureBnbChain(window.ethereum);
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    connectButton.textContent = accounts[0] ? shortAddress(accounts[0]) : "Connect Wallet";
    launchNote.textContent = "Wallet connected to BNB Chain. No transaction has been requested.";
  } catch (error) {
    connectButton.textContent = "Connect Wallet";
    launchNote.textContent = error?.message || "Wallet connection was cancelled.";
  }
});

launchButton.addEventListener("click", async () => {
  if (!window.ethereum) {
    launchNote.textContent = "Please install a BNB Chain compatible wallet before buying FOUR.";
    return;
  }
  try {
    if (!validRecipient(PURCHASE_RECIPIENT)) {
      launchNote.textContent = "Purchase recipient is not configured yet. Add the BNB Chain address in app.js.";
      return;
    }
    await ensureBnbChain(window.ethereum);
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    if (accounts[0]) connectButton.textContent = shortAddress(accounts[0]);
    const amount = amountInput.value;
    const transactionHash = await window.ethereum.request({
      method: "eth_sendTransaction",
      params: [{ from: accounts[0], to: PURCHASE_RECIPIENT, value: bnbToHexWei(amount) }]
    });
    launchNote.textContent = `Purchase submitted: ${transactionHash}`;
  } catch (error) {
    launchNote.textContent = error?.message || "The purchase was cancelled.";
  }
});

document.querySelectorAll("[data-amount]").forEach((button) => {
  button.addEventListener("click", () => {
    amountInput.value = button.dataset.amount;
    document.querySelectorAll("[data-amount]").forEach((item) => item.classList.toggle("active", item === button));
    launchNote.textContent = `${button.dataset.amount} BNB selected. Confirm the recipient and amount in your wallet when buying.`;
  });
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
