# Play a round on one PC

Use three accounts in the same Remix VM. No browser wallet is needed. For a shared game on different PCs, use [Ethereum Sepolia](DEPLOYMENT.md).

## Setup

1. Compile `CanvasClash.sol` with Solidity 0.8.24, Shanghai and optimizer 200.
2. Choose Remix VM and **Account 1**. This is the artist, A. Select **CanvasClash** and deploy with Value **0**.
3. Copy the game's deployed address. Call it GAME. Record the public addresses of Accounts 2 and 3 as B and C. Switch back to A.
4. Open the game. Click **Call** next to `ink`. Copy the token address. Select **CanvasInk** under Deploy. Under Deployed Contracts use **Add Contract** with the token address. Use this existing instance for the INK calls.
5. Below, replace A, B, C and GAME with their full addresses. For functions with several fields enter each argument separately, in order.

## First round

| Who | Instance | Action | Expected result |
| --- | --- | --- | --- |
| A | Game | `invite(B)` then `invite(C)` | Each player has 25 canvases. |
| A | INK | `buyINK()` with **6 Gwei** | A holds 6 INK. |
| A | INK | Reset Value to **0**, then `transfer(GAME,6)` | Game pool is 6. |
| B | INK | `buyINK()` with **14 Gwei** | B holds 14 INK. Reset Value to **0**. |
| A | Game | `submit("ipfs://local-test/art.json")` | On a fresh game the first artwork has ID 1. A has 24 canvases. |
| B | Game | `likeArt(1)` | One like. |
| C | Game | `likeArt(1)` | Two likes. |
| A | Game | `claimReward(1)` | A earns 6 INK. |
| A | INK | `approve(GAME,4)` | Authorizes the mint fee. |
| A | Game | `mintArt(1)` | A owns NFT 1. |
| A | Game | `listArt(1,5)` | Price is 5 INK. |
| B | INK | `approve(GAME,5)` | Authorizes the purchase. |
| B | Game | `buyArt(1,A,5)` | B owns NFT 1. The listing clears. |
| B | INK | `redeemINK(1)` | B receives 1 Gwei before simulated gas. |

Read `ownerOf(1)` on the game and `balanceOf(B)` on INK. Expected results are B's address and 8 INK. Use `balanceOf(A)` to see 7, and `pool()` on the game to see 4.

The VM artwork URI is a placeholder. For a visible NFT use your own image and accessible metadata. One address can vote once per drawing. The artist cannot vote for their own submission.
