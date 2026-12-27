import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "vite";
import { connectDb, seedDemo } from "../server/db.js";
import { createApp } from "../server/app.js";
import config from "../vite.config.js";

test("Vite proxy preserves same-origin login and rejects cross-origin login", async (t) => {
  const db = await connectDb({ memory: true });
  t.after(() => db.close());
  await seedDemo(db);
  const api = createApp(db, { demo: true }).listen(0, "127.0.0.1");
  await once(api, "listening");
  t.after(() => new Promise((resolve) => api.close(resolve)));

  // Use the real development proxy options, with an ephemeral API port.
  const vite = await createServer({
    ...config,
    configFile: false,
    // Only exercise HTTP proxying; dependency scanning is unnecessary.
    optimizeDeps: { noDiscovery: true, include: [] },
    server: {
      ...config.server,
      host: "127.0.0.1",
      port: 0,
      strictPort: true,
      hmr: false,
      proxy: {
        "/api": {
          ...config.server.proxy["/api"],
          target: "http://127.0.0.1:" + api.address().port,
        },
      },
    },
  });
  await vite.listen();
  t.after(() => vite.close());
  const origin = "http://127.0.0.1:" + vite.httpServer.address().port;
  const login = (requestOrigin, fetchSite) =>
    fetch(origin + "/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: requestOrigin,
        "Sec-Fetch-Site": fetchSite,
      },
      body: JSON.stringify({
        email: "student@campushire.demo",
        password: "CampusDemo123!",
      }),
    });
  const legitimate = await login(origin, "same-origin");
  assert.equal(legitimate.status, 200);
  const cookie = legitimate.headers.get("set-cookie").split(";")[0];
  const identity = await fetch(origin + "/api/me", {
    headers: { Cookie: cookie },
  });
  assert.equal(identity.status, 200);
  assert.equal((await identity.json()).user.role, "student");

  const blocked = await login("https://evil.example", "cross-site");
  assert.equal(blocked.status, 403);
  assert.equal((await blocked.json()).error, "Cross-origin request blocked");
});
