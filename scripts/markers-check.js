/* Markers check: runs preview/markers in a phone-sized browser, once as a web
   page and then with a pretend native app around it, and checks the phone is
   always handed back as it was. The native half is a mock: it checks what the
   page asks the phone to do, not what a real iPhone does with it.
   Usage: node scripts/markers-check.js   (needs the playwright package) */
var playwright = require("playwright");
var http = require("http");
var fs = require("fs");
var path = require("path");
var assert = require("assert");

var ROOT = path.join(__dirname, "../preview/markers");
var PAGE = process.env.MARKERS_PAGE || path.join(ROOT, "index.html"); // to check another version of the page
var TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2" };

function near(a, b, what) { assert(Math.abs(a - b) < 0.006, what + ": expected " + b + ", got " + a); }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* the pretend phone: lives outside the page, so it survives a reload */
function newPhone(platform, o) {
  return Object.assign({ platform: platform, brightness: platform === "ios" ? 0.42 : -1, awake: false, bar: true, fail: [], missing: [], slow: {}, calls: [] }, o);
}
function answer(phone) {
  return async function (plugin, method, arg) {
    phone.calls.push(method);
    if (phone.fail.includes(method)) throw new Error(method + " failed");
    var read = phone.brightness; // iOS reads at once but writes a moment later
    await wait(phone.slow[method] || 5);
    if (method === "getBrightness") return { brightness: read };
    if (method === "setBrightness") {
      if (phone.platform === "ios") assert(arg.brightness >= 0 && arg.brightness <= 1, "iOS was sent " + arg.brightness);
      phone.brightness = arg.brightness;
    }
    if (method === "keepAwake") phone.awake = true;
    if (method === "allowSleep") phone.awake = false;
    if (method === "hide") phone.bar = false;
    if (method === "show") phone.bar = true;
    return {};
  };
}
function bridge(cfg) {
  var P = {}, all = { ScreenBrightness: ["getBrightness", "setBrightness"], KeepAwake: ["keepAwake", "allowSleep"], StatusBar: ["hide", "show"] };
  Object.keys(all).forEach(function (n) {
    if (cfg.missing.includes(n)) return;
    P[n] = {};
    all[n].forEach(function (m) { P[n][m] = function (a) { return window.phoneCall(n, m, a); }; });
  });
  window.Capacitor = { isNativePlatform: function () { return true; }, getPlatform: function () { return cfg.platform; }, Plugins: P };
}
function setVisible(page, v) {
  return page.evaluate(function (v) {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: v ? "visible" : "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  }, v);
}
async function touch(page, type, pts) {
  page.cdp = page.cdp || await page.context().newCDPSession(page);
  await page.cdp.send("Input.dispatchTouchEvent", { type: type, touchPoints: pts.map(function (p, i) { return { x: p[0], y: p[1], id: i }; }) });
}
async function drag(page, fingers, dy) {
  var at = function (y) { return [[120, y], [260, y]].slice(0, fingers); };
  await touch(page, "touchStart", at(300));
  for (var i = 1; i <= 5; i++) await touch(page, "touchMove", at(300 + dy * i / 5));
  await touch(page, "touchEnd", []);
  await wait(60);
}
async function hold(page) {
  await touch(page, "touchStart", [[120, 300], [260, 300]]);
  await wait(1800);
  await touch(page, "touchEnd", []);
  await wait(60);
}
var showing = function (page) { return page.evaluate(function () { return document.getElementById("show").style.display === "block"; }); };
var dim = function (page) { return page.evaluate(function () { return +document.getElementById("dim").style.opacity; }); };
async function level(page, v) {
  await page.evaluate(function (v) { var l = document.getElementById("lv"); l.value = v; l.dispatchEvent(new Event("input")); }, v);
}
async function show(page) { await page.click("#go"); await wait(150); }
async function exit(page) { await page.keyboard.press("Escape"); await wait(80); }

var tests = [
  ["web: drag dims with a layer, exit returns to setup", null, async function (page) {
    await show(page);
    assert(await showing(page));
    near(await dim(page), 0, "dim at 100%");
    await drag(page, 2, 200);
    var d = await dim(page);
    assert(d > 0.3 && d < 0.95, "two-finger drag down should dim, got " + d);
    await drag(page, 2, -400);
    near(await dim(page), 0, "dim after dragging back up");
    await hold(page);
    assert(!(await showing(page)), "two-finger hold should exit");
  }],
  ["web: one finger does nothing", null, async function (page) {
    await show(page);
    await drag(page, 1, 200);
    near(await dim(page), 0, "dim");
    assert(await showing(page));
  }],
  ["web: leaving while the wake lock is still being granted lets go of it", null, async function (page) {
    await page.evaluate(function () {
      window.locks = 0;
      Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: function () {
        return new Promise(function (r) { setTimeout(function () { window.locks++; r({ addEventListener: function () {}, release: async function () { window.locks--; } }); }, 400); });
      } } });
    });
    await show(page); await exit(page); await wait(500);
    assert.strictEqual(await page.evaluate(function () { return window.locks; }), 0, "wake locks still held");
  }],
  ["web: the hold hint can be read in light mode", null, async function (page) {
    var c = await page.evaluate(function () { return [getComputedStyle(document.getElementById("hold")).color, getComputedStyle(document.querySelector("#hold i")).backgroundColor]; });
    assert.deepStrictEqual(c, ["rgb(255, 255, 255)", "rgb(255, 255, 255)"]);
  }],
  ["iOS: show sets brightness, stays awake, hides the bar; exit undoes all three", newPhone("ios"), async function (page, phone) {
    await level(page, 80); await show(page);
    near(phone.brightness, 0.8, "showing"); assert(phone.awake); assert(!phone.bar); near(await dim(page), 0, "dim layer");
    await drag(page, 2, 100);
    assert(phone.brightness < 0.75, "drag should lower the real brightness, got " + phone.brightness);
    await hold(page);
    near(phone.brightness, 0.42, "after exit"); assert(!phone.awake); assert(phone.bar);
  }],
  ["iOS: background hands brightness back, returning takes it again", newPhone("ios"), async function (page, phone) {
    await show(page); near(phone.brightness, 1, "showing");
    await setVisible(page, false); await wait(60);
    near(phone.brightness, 0.42, "in the background");
    phone.brightness = 0.3; // changed by the person while away
    await setVisible(page, true); await wait(100);
    near(phone.brightness, 1, "back"); assert(phone.awake);
    await exit(page); near(phone.brightness, 0.3, "after exit");
  }],
  ["iOS: a quick flick away and back still remembers the phone's own level", newPhone("ios", { slow: { setBrightness: 60 } }), async function (page, phone) {
    await show(page);
    await setVisible(page, false); await setVisible(page, true); await wait(300);
    near(phone.brightness, 1, "back");
    await exit(page); near(phone.brightness, 0.42, "after exit");
  }],
  ["iOS: exit before the brightness read comes back changes nothing", newPhone("ios", { slow: { getBrightness: 300 } }), async function (page, phone) {
    await show(page); await exit(page); await wait(400);
    near(phone.brightness, 0.42, "after exit"); assert(!phone.awake);
  }],
  ["iOS: killed while showing, put right on next launch", newPhone("ios"), async function (page, phone) {
    await show(page); near(phone.brightness, 1, "showing");
    await page.evaluate(function () { localStorage.setItem("keep", localStorage.getItem("markers-bright")); });
    var kept = await page.evaluate(function () { return localStorage.getItem("keep"); });
    assert(kept && kept !== "null", "nothing noted for recovery");
    await page.reload(); // a tidy close hands it back, so put the crash state back
    await wait(60);
    phone.brightness = 1;
    await page.evaluate(function () { localStorage.setItem("markers-bright", localStorage.getItem("keep")); });
    await page.reload(); await wait(100);
    near(phone.brightness, 0.42, "after relaunch");
  }],
  ["iOS: relaunch leaves a brightness the person has since changed", newPhone("ios", { brightness: 0.6 }), async function (page, phone) {
    await page.evaluate(function () { localStorage.setItem("markers-bright", JSON.stringify({ was: 0.2, set: 1 })); });
    await page.reload(); await wait(100);
    near(phone.brightness, 0.6, "after relaunch");
  }],
  ["iOS: if brightness can't be read it is never changed, the dim layer is used", newPhone("ios", { fail: ["getBrightness"] }), async function (page, phone) {
    await level(page, 50); await show(page);
    near(await dim(page), 0.5, "dim layer"); assert(!phone.calls.includes("setBrightness"));
    await exit(page); assert(!phone.calls.includes("setBrightness")); assert(!phone.awake); assert(phone.bar);
  }],
  ["iOS: if brightness can't be set the dim layer takes over", newPhone("ios", { fail: ["setBrightness"] }), async function (page, phone) {
    await level(page, 50); await show(page);
    near(await dim(page), 0.5, "dim layer");
    assert(phone.calls.filter(function (c) { return c === "setBrightness"; }).length < 3, "kept retrying");
    await exit(page); assert(!phone.awake); assert(phone.bar);
  }],
  ["iOS: brightness plugin missing, everything else still handed back", newPhone("ios", { missing: ["ScreenBrightness"] }), async function (page, phone) {
    await show(page); assert(phone.awake);
    await exit(page); assert(!(await showing(page))); assert(!phone.awake); assert(phone.bar);
  }],
  ["iOS: keep-awake and status bar missing, brightness still handed back", newPhone("ios", { missing: ["KeepAwake", "StatusBar"] }), async function (page, phone) {
    await show(page); near(phone.brightness, 1, "showing");
    await exit(page); near(phone.brightness, 0.42, "after exit");
  }],
  ["Android: exit gives the system its brightness back", newPhone("android"), async function (page, phone) {
    await level(page, 60); await show(page); near(phone.brightness, 0.6, "showing");
    await exit(page); assert.strictEqual(phone.brightness, -1); assert(!phone.awake); assert(phone.bar);
  }]
];

(async function () {
  var server = http.createServer(function (q, r) {
    var f = path.join(ROOT, path.normalize(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (path.basename(f) === "index.html") f = PAGE;
    fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPES[path.extname(f)] || "text/plain" }); r.end(b); });
  }).listen(0, "127.0.0.1");
  await new Promise(function (r) { server.once("listening", r); });
  var url = "http://127.0.0.1:" + server.address().port + "/";
  var browser = await playwright.chromium.launch();
  var failed = 0;
  for (var [name, phone, run] of tests) {
    var ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: "light", serviceWorkers: "block" });
    var page = await ctx.newPage(), errors = [];
    page.on("pageerror", function (e) { errors.push(e.message); });
    try {
      if (phone) { await page.exposeFunction("phoneCall", answer(phone)); await page.addInitScript(bridge, { platform: phone.platform, missing: phone.missing }); }
      await page.goto(url); await wait(50);
      await run(page, phone);
      assert.deepStrictEqual(errors, [], "script errors");
      console.log("ok    " + name);
    } catch (e) { failed++; console.log("FAIL  " + name + "\n      " + e.message.split("\n")[0]); }
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log("\n" + (tests.length - failed) + " of " + tests.length + " passed");
  process.exit(failed ? 1 : 0);
})();
