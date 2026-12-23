// Read-only JSON API. The demo path does not use any network credentials.
import {createServer} from "node:http";
import {readFileSync} from "node:fs";
import {snapshotRoute} from "./snapshot.mjs";

const keys = ["RPC_URL", "GAME_ADDRESS", "INK_ADDRESS"];
const configured = keys.filter(key => Boolean(process.env[key]));
if (configured.length && configured.length !== keys.length) {
  throw new Error("Set all three Sepolia settings or remove all three to use the local demo.");
}
const live = configured.length === keys.length;
const route = live ? (await import("./live.mjs")).route :
  snapshotRoute(JSON.parse(readFileSync(new URL("./demo-record.json",import.meta.url),"utf8")));

let busy = 0;
const server = createServer(async (req,res)=>{
  function send(status, data) {
    res.writeHead(status, {"Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"});
    res.end(JSON.stringify(data,null,2)+"\n");
  }
  if (req.method!=="GET") return send(405,{error:"GET only"});
  if (busy>=8) return send(429,{error:"Busy, retry later"});
  busy++;
  try { send(...await route(req.url.split("?")[0].toLowerCase())); }
  catch { send(503,{error:"Check the RPC, network, addresses and token ID."}); }
  finally { busy--; }
});
const port = Number(process.env.PORT || 3000);
const host = process.env.RENDER === "true" ? "0.0.0.0" : "127.0.0.1";
server.listen(port,host,()=>console.log(
  "Canvas Clash | "+(live ? "Ethereum Sepolia" : "Local simulation")+" | http://"+host+":"+port
));
