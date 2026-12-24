# Canvas Clash

A three-player art game in Solidity. Two teammates vote on an artist's drawing. The artist earns INK, mints the drawing as an NFT and sells it to a buyer. The smart contracts record votes, payments and ownership. Players create their art outside Remix.

[Open in Remix](https://app.remix.live/?#version=soljson-v0.8.24+commit.e11b9ed9.js&optimize=true&runs=200&evmVersion=shanghai&autoCompile=true&url=https://github.com/231749-create/CanvasClash/blob/main/CanvasClash.sol) · [Download the project ZIP](https://github.com/231749-create/CanvasClash/archive/refs/heads/main.zip) · [View the passing test run](https://github.com/231749-create/CanvasClash/actions/runs/51432982262)

## Quick check for your teammate

**Use Remix VM. No wallet, installation or real money is needed for this check.**

1. Click **Open in Remix** above. If the file doesn't appear, extract the ZIP and upload just [CanvasClash.sol](CanvasClash.sol) through **Files** at [Remix](https://app.remix.live/).
2. Open **Compile**. Select Solidity **0.8.24**, EVM **Shanghai** and optimizer **200 runs**. Compile the file. Remix needs internet access for the pinned OpenZeppelin imports.
3. Open **Deploy** on the left. Choose **Remix VM** and the contract **AutoDemo**. Enter **20** in Value and choose **Gwei**. Click **Deploy** once.
4. Under **Deployed Contracts**, open the new instance. Click **Call** beside **passed**. The expected result is **true**. Save a screenshot with the deployed contract and result.
5. Open the deployment transaction in the bottom terminal. Look for the `Sold` and `CanvasClashPassed` events. The buyer owns NFT 1. The demo returns the 20 Gwei deposit and the VM charges simulated gas separately.

If a browser wallet asks for a signature, cancel and select Remix VM. For an out-of-gas error, try a gas limit of `10000000`. For a value error, check **20 Gwei** again. Remix may reset Value after a transaction.

## What happens in AutoDemo

| Event | Artist INK | Buyer INK | Reward pool INK |
| --- | ---: | ---: | ---: |
| Group funded | 0 | 14 | 6 |
| Two votes and reward | 6 | 14 | 0 |
| Artist pays mint fee | 2 | 14 | 4 |
| Buyer pays 5 INK | 7 | 9 | 4 |
| Artist buys a canvas | 5 | 9 | 6 |
| Second drawing earns a reward | 11 | 9 | 0 |
| Everyone redeems INK | 0 | 0 | 0 |

Each INK represents one Gwei deposited into the exchange. The demo uses placeholder artwork links. It rejects self-votes, duplicate votes, repeated claims and an incorrect purchase price. It checks that the sale transfers the NFT and clears the listing.

## Which contract should I select?

| Contract | Purpose |
| --- | --- |
| **AutoDemo** | Run the full local test on deployment. Use 20 Gwei in Remix VM. |
| **CanvasClash** | Play by hand with three VM accounts. Deploy with zero value and follow [the practice guide](PRACTICE.md). |
| **CanvasInk** | Use the existing currency contract at the game's `ink()` address. |
| **SepoliaClash** | Start one shared game on Ethereum Sepolia. The captain deploys once after [testnet setup](DEPLOYMENT.md). |
| CanvasClashVMTest and DemoPeer | Local test helpers. The automatic demo calls these for you. |

## Try the server

[See the recorded JSON receipts](examples/local-receipts.json) from the automated test. To produce your own, install [Node.js 22](https://nodejs.org/) or newer. On Windows, extract the ZIP, then double-click **START-DEMO.cmd**. It installs development packages in the folder, runs tests and starts a read-only server.

Keep the window open. Visit [the result](http://127.0.0.1:3000/), [NFT 1](http://127.0.0.1:3000/art/1) and [all local receipts](http://127.0.0.1:3000/demo). Press Ctrl+C to stop the server.

In a terminal on Windows, macOS or Linux, the equivalent commands are

```sh
npm install --include=dev
npm run demo
```

The API serves a snapshot from a second test using three separate wallets. This test stops after the buyer redeems 1 INK. The artist has 7 INK, the buyer has 8 INK and the pool holds 4 INK. The server labels these as local results.

## Group demonstration

Each browser runs its own private VM. For a game shared across PCs use [the Sepolia guide](DEPLOYMENT.md). Check [the verification record](CHECKS.md) and collect real public receipts in your own copy of [EVIDENCE.txt](EVIDENCE.txt).

[Set up the JSON server on Render](https://render.com/deploy?repo=https://github.com/231749-create/CanvasClash). The blueprint requests a free instance. Review the plan before approving. Its default mode serves a new local simulation. Switch to live Sepolia reads after deployment.

This is an unaudited classroom prototype. Use test funds only. Keep wallet recovery phrases, private keys and RPC credentials out of the repository.
