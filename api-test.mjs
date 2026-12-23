// No API key, public RPC, or wallet is used. Check the recorded local receipts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { snapshotRoute } from "./snapshot.mjs";

const data=JSON.parse(readFileSync("demo-record.json","utf8"));
const route=snapshotRoute(data);
const [status,health]=await route("/health");
assert.equal(status,200);
assert.equal(health.mode,"local-snapshot");
const [,summary]=await route("/");
assert.equal(summary.pricePaidINK,"5");
assert.equal(summary.buyerAfterSaleINK,"9");
assert.equal(summary.buyerAfterRedemptionINK,"8");
assert.equal(summary.poolINK,"4");
const [,sale]=await route(health.sale.toLowerCase());
assert.equal(sale.success,true);
assert.equal(sale.transfers[0].amount,"5");
assert.equal(sale.transfers[1].tokenId,"1");
assert.equal(sale.transfers[1].to,data.artwork.owner);
assert(!("proof" in sale));
const [,buyer]=await route(health.buyer.toLowerCase());
assert.equal(buyer.INK,"8");
assert.equal(buyer.artworks,"1");
assert.equal((await route("/art/1"))[1].owner,buyer.wallet);
assert.equal((await route("/art/0"))[0],404);
assert.equal((await route("/tx/0xBAD"))[0],404);
assert.equal((await route("/demo"))[1].transactions.setup.success,true);
console.log("PASS | Snapshot API and transaction receipts");
