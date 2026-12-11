/* Projects shown in every concept. kind = what the studio made. */
window.ES = {
  intro: "Eltio Studio makes websites and apps. Designed and built in-house, start to finish, and kept simple.",
  email: "hello@eltio.studio",
  projects: [
    { id:"os", name:"Out & Scout", kind:"App", year:"2026", note:"location scouting for iphone, live on the app store", look:"photo", imgs:["os-1","os-2","os-3","os-4"] },
    { hidden:true, id:"hs", name:"Helical Sound", kind:"Website", year:"2026", note:"music and sound studio, film index with instant play", look:"web", imgs:["hs-1","hs-2"] },
    { id:"eo", name:"Elliot Holbrow", kind:"Website", year:"2026", note:"cinematographer, films play in place from the index", look:"web", imgs:[] },
    { id:"ag", name:"Aglo", kind:"App", year:"2026", note:"a quieter home screen, breathe before the scroll", look:"screens", imgs:["ag-1","ag-2","ag-4","ag-3"] },
    { id:"lw", name:"Lampwerk", kind:"App", year:"2026", note:"lighting plans for film crews", look:"screens", imgs:["lw-1","lw-4","lw-2","lw-3","lw-5"] },
    { hidden:true, id:"gr", name:"Grip", kind:"App", year:"2026", note:"climbing log with film review", look:"screens", imgs:["gr-1","gr-2","gr-4","gr-3"] },
    { hidden:true, id:"sy", name:"Systems", kind:"Software", year:"2026", note:"the office for small production companies", look:"screens", imgs:["sy-1","sy-2","sy-3","sy-4"] }
  ]
};
/* Credits v5: Helical is the template. Website frames first, then the product. Types: web, pair, phone, land, inset (photo or print sitting on the grey). */
ES.built = {
  os:"native iPhone app in Swift and SwiftUI, built in Xcode. site built by us, hosted on GitHub Pages",
  hs:"Cargo site with our own film player. films stream from Bunny Stream, visits counted on Umami",
  ag:"native iPhone app in SwiftUI, using Apple's Screen Time tools. site hosted on GitHub Pages",
  eo:"Cargo site with our own video player and scrub previews. films stream from Vimeo, code served from GitHub Pages",
  lw:"native iPhone app in SwiftUI, with ARKit for scanning the room. site hosted on GitHub Pages"
};
ES.slides = {
  os:[["appL","the app: tap through a recce, from the shutter to the pdf","live/ostap/index.html","s/os-vf"],
      ["inset","in hand: a viewfinder that reads the light","f/os-01-viewfinder"],
      ["liveD","the real site, scroll it","live/os/index.html","f/w2-os-d-2"],
      ["inset","your shoot day on the lock screen","f/os-lock"]],
  hs:[["liveD","the real site: scroll it, open a film","live/hs/test/index.html","f/hs-d-index"],
      ["liveM","on a phone the film slides up from the list","live/hs/test/index.html","f/hs-m-index"],
      ["web","films start the moment you click","f/hs-d-play"],
      ["pair","a film playing, and the studio's info","f/hs-m-play","f/hs-m-info"]],
  eo:[["liveD","the real site: every film on one index","live/eo/index.html","f/eo-d-list"],
      ["liveM","Pléi, open on a phone","live/eo/index.html?open=Pl%C3%A9i","f/eo-m-open"],
      ["liveD","Polène SS24, playing in place","live/eo/index.html?open=Pol%C3%A8ne","f/eo-d-open"],
      ["liveM","the index on a phone, scroll it","live/eo/index.html","f/eo-m-list"]],
  ag:[["appM","the app: tap Begin, then search Instagram","live/agapp/index.html","s/ag-a"],
      ["appM","a day on the home screen, sunrise to night","live/agapp/index.html?go=home&m=play","s/ag-b"],
      ["liveD","the real site: the sky moves through a day as you scroll","live/ag2/index.html","f/ag2-d"],
      ["liveM","the site on a phone","live/ag2/index.html","f/ag2-m"]],
  lw:[["appS","the app: open a plot, switch lamps, tap one to change it","live/lwapp/app.html","f/lw-send"],
      ["liveD","the real site: drag the lamps, scroll it","live/lw/index.html","f/w-lw-d-0"],
      ["liveM","the site on a phone","live/lw/index.html","f/w-lw-m-0"],
      ["inset","the rig drawing it exports","f/lw-rig1"]]
};
ES.projects = ES.projects.filter(function(p){return !p.hidden});
