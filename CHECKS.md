# What has been verified

[GitHub Actions run 51432982262](https://github.com/231749-create/CanvasClash/actions/runs/51432982262) completed successfully. The tested source is [commit 5ffc262](https://github.com/231749-create/CanvasClash/commit/5ffc2623b41ff71cfde5c4702560a1729f396ec9). A copy of the [local receipts](examples/local-receipts.json) is included so the group can inspect the result without installing software.

## Results

| Check | Observed result |
| --- | --- |
| Compilation | Solidity 0.8.24, Shanghai, 200 optimizer runs |
| AutoDemo | Deployed with 20 Gwei and the passed flag returned true |
| Local exchange | Minted 20 INK, redeemed 14 during group setup and retained 6 in the pool |
| NFT sale | Token 1 moved to the buyer and 5 INK moved to the artist |
| Final local balances after one further redemption | Artist 7 INK, buyer 8 INK, pool 4 INK |
| Automated HTTP smoke test | Health, artwork 1 and local receipt endpoints responded on the GitHub runner |

The two test chains were temporary Ganache instances. One used chain ID 1337 for AutoDemo and the other used 11155111 to exercise the Sepolia-specific constructor locally. The second test sends no public transactions. The temporary HTTP server stopped when the job ended.

## Evidence still to collect

- [ ] Public Ethereum Sepolia deployment and its confirmed explorer link.
- [ ] Actual group artwork, two votes, mint, sale and wallet redemption.
- [ ] Hosted service URL and live API proof matching the public sale.

The [deployment guide](DEPLOYMENT.md) covers these steps. For a local practice round use [PRACTICE.md](PRACTICE.md).
