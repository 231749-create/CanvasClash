// test.mjs - in-memory EVM only. No public RPC or wallet credentials.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import solc from "solc";
import ganache from "ganache";
import { BrowserProvider, ContractFactory, Contract } from "ethers";

const file = "CanvasClash.sol";
const source = fs.readFileSync(file, "utf8");
const prefix = "@openzeppelin/contracts@5.2.0/";
const root = path.resolve("node_modules/@openzeppelin/contracts");
function findImports(name) {
  if (!name.startsWith(prefix)) return {error:"Unexpected import " + name};
  const target = path.resolve(root, name.slice(prefix.length));
  if (!target.startsWith(root + path.sep) || !target.endsWith(".sol"))
    return {error:"Invalid import path"};
  return {contents:fs.readFileSync(target,"utf8")};
}
const input = {
  language: "Solidity",
  sources: {[file]:{content:source}},
  settings: {
    optimizer:{enabled:true,runs:200}, evmVersion:"shanghai",
    outputSelection:{"*":{"*":["abi","evm.bytecode.object"]}}
  }
};
const build = JSON.parse(solc.compile(JSON.stringify(input), {import:findImports}));
for (const e of build.errors || []) console.log(e.formattedMessage);
assert(!(build.errors || []).some(e=>e.severity==="error"),"Compilation failed");
const defs = build.contracts[file];
const test = defs.CanvasClashVMTest;
const vm = ganache.provider({chain:{chainId:1337,hardfork:"shanghai"},logging:{quiet:true}});
try {
  const provider = new BrowserProvider(vm);
  provider.pollingInterval = 100;
  const signer = await provider.getSigner();
  const driver = await new ContractFactory(test.abi, "0x"+test.evm.bytecode.object, signer).deploy();
  await driver.waitForDeployment();
  const game = new Contract(await driver.game(), defs.CanvasClash.abi, provider);
  const token = new Contract(await driver.token(), defs.CanvasInk.abi, provider);
  assert.equal(await driver.passed(),false);
  await assert.rejects(driver.runDemo.staticCall({value:1n}));
  const receipt = await (await driver.runDemo({value:20_000_000_000n})).wait();
  assert.equal(receipt.status,1);
  assert.equal(await driver.passed(),true);
  assert.equal(await game.ownerOf(1),await driver.buyer());
  assert.equal(await game.price(1),0n);
  assert.equal(await token.totalSupply(),0n);
  const events = receipt.logs.filter(l=>l.address.toLowerCase()===game.target.toLowerCase())
     .map(l=>game.interface.parseLog(l)).filter(Boolean);
  const sale = events.find(e=>e.name==="Sold");
  assert(sale, "Missing Sold event");
  assert.equal(sale.args.amount,5n);
  assert.equal(sale.args.buyer,await driver.buyer());
  await assert.rejects(driver.runDemo.staticCall({value:20_000_000_000n}));
  const auto = defs.AutoDemo;
  const demo = await new ContractFactory(auto.abi, "0x"+auto.evm.bytecode.object, signer)
    .deploy({value:20_000_000_000n,gasLimit:10000000n});
  await demo.waitForDeployment();
  assert.equal(await demo.passed(), true);
  const sc = defs.SepoliaClash;
  await assert.rejects(provider.estimateGas(await new ContractFactory(sc.abi,"0x"+sc.evm.bytecode.object,signer)
    .getDeployTransaction({value:20_000_000_000n})));
  console.log("PASS on the local EVM only", {
    compiler:solc.version(), game:game.target, owner:await game.ownerOf(1),
    pricePaid:sale.args.amount.toString(), localHash:receipt.hash,
    gasUsed:receipt.gasUsed.toString()
  });
} finally {
  await vm.disconnect();
}

// A second in-memory chain with the testnet ID checks the new constructor.
// This is still a private simulation. No external RPC or wallet is used.
const sim = ganache.provider({chain:{chainId:11155111,hardfork:"shanghai"},logging:{quiet:true}});
try {
  const p = new BrowserProvider(sim);
  p.pollingInterval = 100;
  const artist = await p.getSigner(0);
  const buyer = await p.getSigner(1);
  const other = await p.getSigner(2);
  const sc = defs.SepoliaClash;
  const make = new ContractFactory(sc.abi,"0x"+sc.evm.bytecode.object,artist);
  await assert.rejects(p.estimateGas(await make.getDeployTransaction({value:1n})));
  const g = await make.deploy({value:20_000_000_000n,gasLimit:10000000n});
  await g.waitForDeployment();
  const t = new Contract(await g.ink(), defs.CanvasInk.abi, artist);
  assert.equal(await g.captain(), artist.address);
  assert.equal(await g.pool(), 6n);
  assert.equal(await t.totalSupply(), 6n);
  assert.equal(await p.getBalance(t.target), 6_000_000_000n);
  assert.equal(await p.getBalance(g.target), 0n);
  const mine = async tx => (await tx).wait();
  const deployReceipt = await g.deploymentTransaction().wait();
  const exchange = deployReceipt.logs
    .filter(l=>l.address.toLowerCase()===t.target.toLowerCase())
    .map(l=>t.interface.parseLog(l)).filter(e=>e?.name==="Exchanged");
  assert.deepEqual(exchange.map(e=>[e.args.boughtInk,e.args.ink]), [[true,20n],[false,14n]]);
  await assert.rejects(g.connect(buyer).invite.staticCall(other.address));
  await mine(g.invite(buyer.address));
  await mine(g.invite(other.address));
  await mine(t.connect(buyer).buyINK({value:14_000_000_000n}));
  await mine(g.submit("ipfs://local-test/art.json"));
  await mine(g.connect(buyer).likeArt(1));
  await mine(g.connect(other).likeArt(1));
  await mine(g.claimReward(1));
  await mine(t.approve(g.target,4));
  const minted = await mine(g.mintArt(1));
  await mine(g.listArt(1,5));
  await mine(t.connect(buyer).approve(g.target,5));
  const sale = await mine(g.connect(buyer).buyArt(1,artist.address,5));
  assert.equal(sale.status,1);
  assert.equal(await g.ownerOf(1),buyer.address);
  assert.equal(await g.price(1),0n);
  assert.equal(await g.pool(),4n);
  assert.equal(await t.balanceOf(artist.address),7n);
  assert.equal(await t.balanceOf(buyer.address),9n);
  const buyerBalance = await t.balanceOf(buyer.address);
  const redeemed = await mine(t.connect(buyer).redeemINK(1));
  assert.equal(await t.balanceOf(buyer.address),8n);
  assert.equal(await t.totalSupply(), 19n);
  if (process.argv.includes("--record")) {
    const network = "Local Ganache simulation only";
    const token = t.target;
    const game = g.target;
    const tx = [deployReceipt, minted, sale, redeemed].map(receipt => ({
      network, success: receipt.status === 1, hash: receipt.hash,
      block: receipt.blockNumber, gasUsed: String(receipt.gasUsed),
      from: receipt.from, to: receipt.to, created: receipt.contractAddress,
      transfers: receipt.logs.flatMap(log => {
        const isArt = log.address.toLowerCase() === game.toLowerCase();
        const event = (isArt ? g : t).interface.parseLog(log);
        if (event?.name !== "Transfer") return [];
        const [from,to,amount] = event.args;
        return [{asset:isArt?"CLASH":"INK", from, to,
          action: BigInt(from)===0n ? "mint" : BigInt(to)===0n ? "burn" : "transfer",
          ...(isArt?{tokenId:String(amount)}:{amount:String(amount)})}];
      })
    }));
    assert.equal(tx[2].transfers.length, 2);
    assert.equal(tx[2].transfers[0].amount, "5");
    assert.equal(tx[2].transfers[1].tokenId, "1");
    const wallets = await Promise.all([artist.address,buyer.address,other.address,game].map(async wallet => ({
      network, wallet, INK: String(await t.balanceOf(wallet)), artworks: String(await g.balanceOf(wallet))
    })));
    const snapshot = {
      network, compiler: solc.version(), game, ink: token, pool: String(await g.pool()),
      afterSaleBuyerINK: String(buyerBalance), afterRedemptionBuyerINK: String(await t.balanceOf(buyer.address)),
      artwork: {network, id:"1", owner:await g.ownerOf(1), collection:game}, wallets,
      transactions: {setup:tx[0],mint:tx[1],sale:tx[2],redemption:tx[3]}
    };
    fs.writeFileSync("demo-record.json", JSON.stringify(snapshot,null,2)+"\n");
  }
  console.log("PASS in a local simulation of the Sepolia flow. No public receipt.");
} finally {
  await sim.disconnect();
}
