# Share a game on Ethereum Sepolia

Remix VM is enough for a private test. For public evidence, the team uses one **SepoliaClash** contract on the Ethereum Sepolia testnet. This is a separate deployment. The addresses and transaction hashes in the local example cannot be used on a public explorer.

## 1. Test wallet

The artist is A. The buyer is B. The second voter is C. Each participant uses a separate lab wallet and approves their own transactions. Anyone can read the receipts without a wallet.

- Install the [official MetaMask extension](https://metamask.com/download) and create a separate test wallet. Keep passwords, private keys and recovery words private.
- Turn on [Show test networks](https://support.metamask.com/configure/networks/how-to-view-testnets-in-metamask/) and select **Ethereum Sepolia**. The chain ID is **11155111**.
- Get free test ETH from a [faucet listed by Ethereum](https://ethereum.org/en/developers/docs/networks/#sepolia). Allow enough for gas as well as the test deposit. Use only test funds.
- Open [Remix](https://app.remix.live/). Compile `CanvasClash.sol` with Solidity 0.8.24, Shanghai and optimization enabled for 200 runs.

## 2. One deployment for the group

1. A chooses **Browser Extension** under Deploy. Verify that both the wallet and Remix are on Ethereum Sepolia. Cancel if a different network appears.
2. A selects **SepoliaClash**, sets Value to **20 Gwei** and clicks **Deploy**. Check the network and gas estimate before signing. After deployment, reset Value to **0**.
3. During setup the game buys 20 INK, redeems 14 and returns 14 Gwei to A. The pool retains 6 INK for the first reward. Gas is paid separately. Check that `pool()` returns 6, `captain()` returns A and `ink()` gives the currency contract's address.
4. Find the deployment hash on [Sepolia Etherscan](https://sepolia.etherscan.io/). Confirm success. Record the deployment receipt and transaction hash. The two INK events from and to the zero address represent minting and burning. The game is the trader for these two exchanges.
5. Share the game and INK addresses with your group. Each teammate compiles the same file, connects to Sepolia, selects **SepoliaClash** and uses **Add Contract** with the game address. Repeat with **CanvasInk** and the INK address. Reuse the same contracts.
6. A calls `invite(B)` and `invite(C)` using the actual public addresses. B calls `buyINK()` on INK with **14 Gwei**. Save this receipt for a direct wallet purchase. Reset Value to **0**.

## 3. Mint and sell token 1

Use an original PNG or JPG of at least 512 by 512 pixels and under 1 MB. Pin the image on IPFS. Replace the sample content and image CID in [metadata.json](metadata.json), pin that file separately and confirm it loads. Submit the JSON URI. Public data may persist, so omit sensitive information.

1. A calls `submit` on the game with the real metadata URI. Read the number in the Posted event. Substitute that number for 1 if the game already has entries.
2. B and C each call `likeArt(1)`. A calls `claimReward(1)`.
3. A calls `approve(GAME,4)` on CanvasInk, then `mintArt(1)` on the game. Replace GAME with the actual address of the game.
4. A calls `listArt(1,5)`. B calls `approve(GAME,5)` on CanvasInk, then `buyArt(1,A,5)` on the game using the seller's address.
5. Verify that `ownerOf(1)` matches B, `price(1)` is zero and `pool()` is 4. A holds 7 INK and B holds 9 INK. Save the sale receipt. Confirm the transfers of 5 INK from B to A and token 1 from A to B.
6. B calls `redeemINK(1)` and checks for 8 remaining INK. Save this receipt as proof of redemption.

Use [EVIDENCE.txt](EVIDENCE.txt) for your own verified values. Keep the completed record with the group.

## 4. Start the read-only server

[Open the Render setup](https://render.com/deploy?repo=https://github.com/231749-create/CanvasClash). Sign in, review the service and confirm the free plan and any limits before deployment. The included [render.yaml](render.yaml) runs the local EVM tests during the build and starts the API. The service needs no wallet credentials.

**Default demonstration.** With all three settings below absent, the server serves the captured local test data. Check `/health` for `mode: local-snapshot` and `/demo` for all four local receipts.

**Live testnet.** Once the Sepolia transaction is confirmed, add all three settings in the hosting dashboard and restart the service. Keep the provider endpoint in the host's environment. Never add wallet secrets.

| Environment variable | Value |
| --- | --- |
| RPC_URL | An HTTPS Ethereum Sepolia JSON-RPC endpoint from your provider |
| GAME_ADDRESS | Address of your deployed SepoliaClash |
| INK_ADDRESS | Address returned by that same game's ink() |

Check `/health` for `ready: true`, `mode: live-sepolia` and chain `11155111`. The server checks the chain, deployed bytecode and expected symbols. Independently check that the addresses match your deployment.

| Endpoint | What to inspect |
| --- | --- |
| `/wallet/ADDRESS` | INK and NFT balances. Replace ADDRESS with a complete public wallet address. |
| `/art/1` | Owner of the minted artwork. |
| `/tx/HASH` | Status, transfers, gas, block and Sepolia explorer link. Replace HASH with a complete 0x-prefixed transaction hash. |

The live mode reads the public chain through your RPC provider. Local VM hashes cannot be verified there. A 503 can mean an incorrect RPC, network, address or an unminted artwork. Free hosting can go idle. Open the endpoint ahead of a presentation.

The game uses an invitation list. Collusion is possible. The URI check rejects duplicate strings but does not prove authorship. Use only for testnet coursework.
