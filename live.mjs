// server.mjs - read-only Canvas Clash evidence API. Node.js 22 or newer.
// Only the HTTP server imports this module when a public RPC is configured.

const cfg = process.env;
const networks = {"11155111": "https://sepolia.etherscan.io"};
const chain = cfg.CHAIN_ID || "11155111";
const explorer = networks[chain];
const game = (cfg.GAME_ADDRESS || "").toLowerCase();
const ink = (cfg.INK_ADDRESS || "").toLowerCase();
const addr = /^0x[0-9a-f]{40}$/;
const url = cfg.RPC_URL;
if (!Object.hasOwn(networks, chain) || !addr.test(game) || !addr.test(ink)
    || game === ink || !url?.startsWith("https://")) {
  throw Error("Check CHAIN_ID, HTTPS RPC_URL, GAME_ADDRESS and INK_ADDRESS");
}

async function rpc(method, params = []) {
  const r = await fetch(url, {
    method: "POST", headers: {"Content-Type": "application/json"},
    signal: AbortSignal.timeout(8000), redirect: "error",
    body: JSON.stringify({jsonrpc:"2.0",id:1,method,params})
  });
  if (!r.ok) throw Error("RPC error");
  const body = await r.json();
  if (body.error || !("result" in body)) throw Error("Invalid RPC response");
  return body.result;
}
 const read = (to, data) => rpc("eth_call", [{to, data}, "latest"]);
const dec = hex => BigInt(hex).toString();
const ours = value => [game, ink].includes(value?.toLowerCase());
 const word = hex => hex.slice(2).padStart(64, "0");
let readyUntil = 0;

async function verify() {
  if (Date.now() < readyUntil) return;
  const [net, code1, code2] = await Promise.all([
    rpc("eth_chainId"), rpc("eth_getCode",[game,"latest"]), rpc("eth_getCode",[ink,"latest"])
  ]);
  if (dec(net) !== chain || !code1 || !code2 || code1 === "0x" || code2 === "0x")
    throw Error("Network or contract mismatch");
  const [name1, name2, decimals] = await Promise.all([
    read(game, "0x95d89b41"), read(ink, "0x95d89b41"), read(ink, "0x313ce567")
  ]);
  if (!name1.toLowerCase().includes("434c415348") || !name2.toLowerCase().includes("494e4b")
      || dec(decimals) !== "0") throw Error("Wrong token symbols or units");
  readyUntil = Date.now() + 30000;
}

const transfer = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const tail = topic => "0x" + topic.slice(-40);
export async function route(path) {
  if (path === "/" || path === "/health") {
    await verify();
    return [200, {service:"Canvas Clash",mode:"live-sepolia",chain,game,ink,explorer,ready:true}];
  }
  if (/^\/wallet\/0x[0-9a-f]{40}$/.test(path)) {
    await verify();
    const who = path.slice(8);
    const data = "0x70a08231" + word(who);
    const [native, tokens, art] = await Promise.all([
      rpc("eth_getBalance",[who,"latest"]), read(ink,data), read(game,data)
    ]);
    return [200,{chain,wallet:who,wei:dec(native),INK:dec(tokens),artworks:dec(art)}];
  }
  if (/^\/art\/[1-9][0-9]{0,17}$/.test(path)) {
    await verify();
    const id = path.slice(5);
    const param = BigInt(id).toString(16).padStart(64,"0");
    const owner = tail(await read(game,"0x6352211e" + param));
    return [200, {chain,id,owner,collection:game,proof:explorer+"/token/"+game+"?a="+id}];
  }
  if (!/^\/tx\/0x[0-9a-f]{64}$/.test(path))
    return [400,{error:"Use /health, /wallet/0xADDRESS, /art/1 or /tx/0xHASH"}];
  await verify();
  const hash = path.slice(4);
  const receipt = await rpc("eth_getTransactionReceipt",[hash]);
  if (!receipt) return [404,{error:"Pending or unknown on this network"}];
  const logs = receipt.logs.filter(l=>ours(l.address));
  if (!ours(receipt.to) && !ours(receipt.contractAddress) && !logs.length)
    return [404,{error:"Unrelated transaction"}];
  const moves = logs.filter(l=>l.topics[0] === transfer && l.topics.length >= 3).map(l=>{
    const isArt = l.address.toLowerCase() === game;
    return {asset:isArt?"CLASH":"INK",from:tail(l.topics[1]),to:tail(l.topics[2]),
      action:BigInt(l.topics[1])===0n?"mint":BigInt(l.topics[2])===0n?"burn":"transfer",
      ...(isArt?{tokenId:dec(l.topics[3])}:{amount:dec(l.data)})};
  });
  return [200,{chain,hash,success:receipt.status==="0x1",block:dec(receipt.blockNumber),
    from:receipt.from,to:receipt.to,created:receipt.contractAddress,
    gasUsed:dec(receipt.gasUsed),transfers:moves,proof:explorer+"/tx/"+hash}];
}

