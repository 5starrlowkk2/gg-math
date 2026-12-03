// gg math game library: catalog, search, categories, recent games and player.

// GameDistribution games get the current page as their referrer.
function gameDistributionUrl(gameId) {
  const url = new URL(`https://html5.gamedistribution.com/${gameId}/`);
  url.searchParams.set("gd_sdk_referrer_url", window.location.href);
  return url.toString();
}

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "arcade", label: "Arcade" },
  { id: "action", label: "Action" },
  { id: "puzzle", label: "Puzzle" },
  { id: "racing", label: "Racing" },
  { id: "sports", label: "Sports" },
  { id: "math", label: "Math & Brain" },
  { id: "board", label: "Board & Cards" }
];

// Built-in games run from /app/play.html. Embedded games load from their publisher.
// To add a game: add an entry here (and, for a built-in one, a file in /protected/games).
const ALL_GAMES = [
  // Embedded from publishers
  { id: "moto", title: "Moto X3M", emoji: "🏍️", cat: "racing", desc: "Race through stunt-filled motorcycle courses.", tags: "bike motorcycle stunt", art: "linear-gradient(135deg,#ff9a3c,#ff4f6d)", url: () => gameDistributionUrl("5b0abd4c0faa4f5eb190a9a16d5a1b4c") },
  { id: "basketball", title: "Basketball Stars", emoji: "🏀", cat: "sports", desc: "Compete in fast basketball matches.", tags: "basketball hoops 2 player", art: "linear-gradient(135deg,#ff8a3d,#b8410f)", url: () => gameDistributionUrl("69d78d071f704fa183d75b4114ae40ec") },
  { id: "vex", title: "Vex X3M", emoji: "🚵", cat: "racing", desc: "Ride a stunt bike through trap-filled courses.", tags: "vex bike stunt stickman", art: "linear-gradient(135deg,#8e7dff,#3c2f9e)", url: () => gameDistributionUrl("0a3c55fe33ba415f9b761b5831e75b27") },
  { id: "snowRider", title: "Snow Rider 3D", emoji: "❄️", cat: "racing", desc: "Sled down snowy slopes and dodge obstacles.", tags: "sled snow winter 3d", art: "linear-gradient(135deg,#8fd3ff,#3a7bd5)", url: () => gameDistributionUrl("3b79a8537ebc414fb4f9672a9b8c68c8") },

  // Added 2026-12-03 from the GameDistribution catalog (games licensed for embedding)
  { id: "motoPool", title: "Moto X3M Pool Party", emoji: "🏖️", cat: "racing", desc: "Stunt bike courses through water parks and pools.", tags: "moto x3m bike stunt summer", art: "linear-gradient(135deg,#38bdf8,#f472b6)", url: () => gameDistributionUrl("f804d079d19f44d3b951ead4588e974a") },
  { id: "motoSpooky", title: "Moto X3M Spooky Land", emoji: "🎃", cat: "racing", desc: "Halloween-themed motorcycle stunt levels.", tags: "moto x3m bike stunt halloween", art: "linear-gradient(135deg,#f97316,#4c1d95)", url: () => gameDistributionUrl("b8a342904608470a9f3382337aca3558") },
  { id: "driftBoss", title: "Drift Boss", emoji: "🚙", cat: "racing", desc: "Tap to drift around corners without falling off.", tags: "drift car one button", art: "linear-gradient(135deg,#facc15,#ea580c)", url: () => gameDistributionUrl("0a8b51e5eaee42e7b4db83ca00afc92e") },
  { id: "parkingFury3d", title: "Parking Fury 3D", emoji: "🅿️", cat: "racing", desc: "Park cars in tight spots without crashing.", tags: "parking car driving 3d", art: "linear-gradient(135deg,#64748b,#1e293b)", url: () => gameDistributionUrl("5287e4c6339b4c98882a3201bf265fe4") },
  { id: "trafficJam3d", title: "Traffic Jam 3D", emoji: "🚦", cat: "racing", desc: "Race through busy highways at top speed.", tags: "traffic car highway racing 3d", art: "linear-gradient(135deg,#ef4444,#7f1d1d)", url: () => gameDistributionUrl("337302b23b5943d8bcfc501d81d50cdb") },
  { id: "carRush", title: "Car Rush", emoji: "🚗", cat: "racing", desc: "Collect coins and dodge cars on the road.", tags: "car coins arcade racing", art: "linear-gradient(135deg,#22d3ee,#1d4ed8)", url: () => gameDistributionUrl("8d415ce5fb3e4456be9ef2d1f95a2167") },
  { id: "basketRandom", title: "Basket Random", emoji: "🏀", cat: "sports", desc: "Wacky physics basketball for 1 or 2 players.", tags: "basketball random 2 player physics", art: "linear-gradient(135deg,#fb923c,#9a3412)", url: () => gameDistributionUrl("bf1268dccb5d43e7970bb3edaa54afc8") },
  { id: "soccerRandom", title: "Soccer Random", emoji: "⚽", cat: "sports", desc: "Floppy-physics soccer for 1 or 2 players.", tags: "soccer football random 2 player", art: "linear-gradient(135deg,#4ade80,#166534)", url: () => gameDistributionUrl("308d826f20034d7b972f25258c8d0a44") },
  { id: "volleyRandom", title: "Volley Random", emoji: "🏐", cat: "sports", desc: "Silly volleyball matches for 1 or 2 players.", tags: "volleyball random 2 player beach", art: "linear-gradient(135deg,#fde047,#0ea5e9)", url: () => gameDistributionUrl("b6f03bdc505e4d78a17379a5a83e206b") },
  { id: "boxingRandom", title: "Boxing Random", emoji: "🥊", cat: "sports", desc: "Knock out your opponent with ragdoll punches.", tags: "boxing random 2 player fight", art: "linear-gradient(135deg,#f43f5e,#881337)", url: () => gameDistributionUrl("e8c02771085e4c8b9de3deda5e087e0e") },
  { id: "penaltyShooters2", title: "Penalty Shooters 2", emoji: "🥅", cat: "sports", desc: "Take and save penalty kicks to win the cup.", tags: "soccer football penalty goal", art: "linear-gradient(135deg,#22c55e,#14532d)", url: () => gameDistributionUrl("571b9df027e449f78e3869ba19658754") },
  { id: "pool8Ball", title: "Pool 8 Ball Mania", emoji: "🎱", cat: "sports", desc: "Line up your shots and sink the 8 ball.", tags: "pool billiards 8 ball snooker", art: "linear-gradient(135deg,#16a34a,#052e16)", url: () => gameDistributionUrl("565db37e57674c1d9fba3d727671568e") },
  { id: "rooftopSnipers", title: "Rooftop Snipers", emoji: "🎯", cat: "action", desc: "Knock your rival off the roof in a 2-button duel.", tags: "sniper shooter 2 player duel", art: "linear-gradient(135deg,#a855f7,#1e1b4b)", url: () => gameDistributionUrl("c3a70ae98547407a92ebedca8b79fdfa") },
  { id: "fireboyWatergirl", title: "Fireboy and Watergirl", emoji: "🔥", cat: "action", desc: "Guide both heroes through the Forest Temple together.", tags: "fireboy watergirl forest temple 2 player puzzle platformer", art: "linear-gradient(135deg,#ef4444,#3b82f6)", url: () => gameDistributionUrl("a55c9cc9c21e4fc683c8c6857f3d0c75") },
  { id: "bobTheRobber", title: "Bob The Robber", emoji: "🕵️", cat: "action", desc: "Sneak past guards and cameras to pull off the heist.", tags: "stealth sneak robber adventure", art: "linear-gradient(135deg,#334155,#0f172a)", url: () => gameDistributionUrl("18d28481ea514f3c838f9a5a355fb0f7") },
  { id: "stackBall", title: "Stack Ball", emoji: "🟠", cat: "arcade", desc: "Smash down through the spinning tower, avoid black tiles.", tags: "stack ball helix tower smash", art: "linear-gradient(135deg,#f97316,#be123c)", url: () => gameDistributionUrl("5e3ad8d8da854ba5985ac78212520238") },
  { id: "tinyFishing", title: "Tiny Fishing", emoji: "🎣", cat: "arcade", desc: "Cast deep, reel in fish and upgrade your gear.", tags: "fishing idle upgrade", art: "linear-gradient(135deg,#38bdf8,#0c4a6e)", url: () => gameDistributionUrl("5ee4b0222a474e44880b6c6d9f96754d") },
  { id: "goldMiner", title: "Gold Miner", emoji: "⛏️", cat: "arcade", desc: "Swing the claw to grab gold before time runs out.", tags: "gold miner claw classic", art: "linear-gradient(135deg,#fbbf24,#78350f)", url: () => gameDistributionUrl("c50d8a3e26c54b66b67f5059eae2d13d") },
  { id: "rodha", title: "Rodha", emoji: "🌀", cat: "arcade", desc: "Fast reflex game: dodge obstacles on a spinning ring.", tags: "agility reflex circle", art: "linear-gradient(135deg,#ec4899,#4338ca)", url: () => gameDistributionUrl("ec147555caf047899e02c433fc467f55") },
  { id: "bubbleShooterHd", title: "Bubble Shooter HD", emoji: "🫧", cat: "puzzle", desc: "Match three bubbles of the same color to pop them.", tags: "bubble shooter match pop", art: "linear-gradient(135deg,#60a5fa,#c084fc)", url: () => gameDistributionUrl("79a7db22af5f420eb9d56e28fffca87b") },
  { id: "solitaireClassic", title: "Solitaire Classic", emoji: "🂡", cat: "board", desc: "The classic card game. Build the stacks from ace to king.", tags: "solitaire klondike cards patience", art: "linear-gradient(135deg,#15803d,#064e3b)", url: () => gameDistributionUrl("7a53ab6e32c04202bd0a384c50bd1fe7") },

  // Added 2026-12-03: Poki favourites, from their own developers on GameDistribution
  { id: "tableTennisOpen", title: "Table Tennis Open", emoji: "🏓", cat: "sports", desc: "Play table tennis tournaments against players from around the world.", tags: "ping pong table tennis world tour", art: "linear-gradient(135deg,#2563eb,#0f172a)", url: () => gameDistributionUrl("4ffc798ffa08450fa23ceb8935f0ae6d") },
  { id: "pingPong", title: "Ping Pong", emoji: "🏓", cat: "sports", desc: "Quick swipe-to-hit ping pong matches.", tags: "ping pong table tennis", art: "linear-gradient(135deg,#f97316,#1e3a8a)", url: () => gameDistributionUrl("dcf28170ec5940f2b0e3f4a12ac179c9") },
  { id: "basketballLegends", title: "Basketball Legends 2020", emoji: "⛹️", cat: "sports", desc: "Big-head 2-on-2 basketball with dunks and special moves.", tags: "basketball legends 2 player dunk", art: "linear-gradient(135deg,#f59e0b,#7c2d12)", url: () => gameDistributionUrl("3dbd133d0cd9468bafdf2c9812290f4b") },
  { id: "footballLegends", title: "Football Legends 2021", emoji: "⚽", cat: "sports", desc: "Head soccer with superstar players and power shots.", tags: "soccer football head 2 player legends", art: "linear-gradient(135deg,#22c55e,#1e3a8a)", url: () => gameDistributionUrl("ecd138ae69cf4e92b5f5cdd328b6b62e") },
  { id: "footballMasters", title: "Football Masters", emoji: "🏟️", cat: "sports", desc: "Fast arcade soccer matches and tournaments.", tags: "soccer football masters", art: "linear-gradient(135deg,#10b981,#064e3b)", url: () => gameDistributionUrl("38396a4cf1064adc961e704c9893a494") },
  { id: "tennisMasters", title: "Tennis Masters", emoji: "🎾", cat: "sports", desc: "Smash winners in quick arcade tennis matches.", tags: "tennis masters racket", art: "linear-gradient(135deg,#a3e635,#365314)", url: () => gameDistributionUrl("cfd23874aad14e9daa2228891622d579") },
  { id: "penaltyShooters3", title: "Penalty Shooters 3", emoji: "🥅", cat: "sports", desc: "The newest penalty shootout cup.", tags: "soccer football penalty goal", art: "linear-gradient(135deg,#16a34a,#0f172a)", url: () => gameDistributionUrl("ac793d41fb5845e59afaad6292e141e1") },
  { id: "motoWinter", title: "Moto X3M 4 Winter", emoji: "⛄", cat: "racing", desc: "Snowy stunt bike courses full of traps.", tags: "moto x3m bike stunt winter snow", art: "linear-gradient(135deg,#bae6fd,#1e40af)", url: () => gameDistributionUrl("bcacf81441bd4c7799a622171116ea9d") },
  { id: "mrRacer", title: "MR RACER", emoji: "🏁", cat: "racing", desc: "Highway car racing with upgrades and missions.", tags: "car racing highway traffic", art: "linear-gradient(135deg,#ef4444,#111827)", url: () => gameDistributionUrl("a42cb23aca9647b3840f8a7dca61fde5") },
  { id: "nsrStreet", title: "NSR Street Car Racing", emoji: "🌃", cat: "racing", desc: "Race tuned street cars through the city at night.", tags: "street car racing city drift", art: "linear-gradient(135deg,#8b5cf6,#0f172a)", url: () => gameDistributionUrl("d632553ef7264d99aa438310073a6dc3") },
  { id: "speedwayRacing", title: "Speedway Racing", emoji: "🏎️", cat: "racing", desc: "Lap the speedway and beat the other drivers.", tags: "racing speedway car laps", art: "linear-gradient(135deg,#facc15,#b91c1c)", url: () => gameDistributionUrl("f3912e3e2c50405cbce85dee3d138be9") },
  { id: "fireboy2", title: "Fireboy and Watergirl 2", emoji: "💡", cat: "action", desc: "Light Temple: bend light beams to open the way.", tags: "fireboy watergirl light temple 2 player puzzle", art: "linear-gradient(135deg,#fde047,#3b82f6)", url: () => gameDistributionUrl("383ad09b92c7446b9113cccc29630517") },
  { id: "fireboy3", title: "Fireboy and Watergirl 3", emoji: "🧊", cat: "action", desc: "Ice Temple: slide across ice and melt your way through.", tags: "fireboy watergirl ice temple 2 player puzzle", art: "linear-gradient(135deg,#67e8f9,#ef4444)", url: () => gameDistributionUrl("f3a6e1ac0a77412289cbac47658b2b68") },
  { id: "fireboy4", title: "Fireboy and Watergirl 4", emoji: "💎", cat: "action", desc: "Crystal Temple: teleport through crystal portals.", tags: "fireboy watergirl crystal temple 2 player puzzle", art: "linear-gradient(135deg,#c084fc,#ef4444)", url: () => gameDistributionUrl("3790681b69584409b7f681a8e400102d") },
  { id: "fireboy5", title: "Fireboy and Watergirl 5", emoji: "🌋", cat: "action", desc: "Elements: master fire, water, air and earth temples.", tags: "fireboy watergirl elements 2 player puzzle", art: "linear-gradient(135deg,#f97316,#0ea5e9)", url: () => gameDistributionUrl("03f124074b0049f89fdace0cacf8ead5") },
  { id: "vex2", title: "Vex X3M 2", emoji: "🚵", cat: "racing", desc: "More stunt bike courses packed with saws and spikes.", tags: "vex bike stunt stickman", art: "linear-gradient(135deg,#818cf8,#312e81)", url: () => gameDistributionUrl("faf4cfc80f8049f78e1ade958e5332a4") },
  { id: "vex9", title: "Vex 9", emoji: "🏃", cat: "action", desc: "Stickman parkour through deadly obstacle acts.", tags: "vex platformer stickman parkour", art: "linear-gradient(135deg,#94a3b8,#1e293b)", url: () => gameDistributionUrl("8d034584a63642dcb89fa3d24ed6e1b1") },
  { id: "bobTheRobber2", title: "Bob The Robber 2", emoji: "💰", cat: "action", desc: "Bob is back with bigger heists to sneak through.", tags: "stealth sneak robber adventure", art: "linear-gradient(135deg,#475569,#0f172a)", url: () => gameDistributionUrl("34d6aae0257d4e4c8068cbdfc11a8758") },
  { id: "ovo", title: "OvO", emoji: "🤸", cat: "action", desc: "Run, slide and dive through fast parkour levels.", tags: "ovo parkour platformer speedrun", art: "linear-gradient(135deg,#e5e7eb,#374151)", url: () => gameDistributionUrl("1377b99c10284c229423118a941af3b1") },
  { id: "paperIo2", title: "Paper.io 2", emoji: "🟥", cat: "arcade", desc: "Claim territory and cut off your rivals.", tags: "paper io territory snake", art: "linear-gradient(135deg,#f43f5e,#a855f7)", url: () => gameDistributionUrl("5f0b3c36e5204917a1d23e8685a7015e") },
  { id: "masterChess", title: "Master Chess", emoji: "♟️", cat: "board", desc: "Play chess against the computer or a friend.", tags: "chess board strategy 2 player", art: "linear-gradient(135deg,#a8a29e,#292524)", url: () => gameDistributionUrl("b2a3398e327b4f6da665759d6730aab4") },
  // Added 2026-12-03 from GameMonetize: their games may be embedded on any website.
  { id: "highwayRush", title: "Highway Rush Car", emoji: "🛣️", cat: "racing", desc: "Weave through highway traffic at top speed.", tags: "car traffic highway racing", art: "linear-gradient(135deg,#f97316,#1e293b)", gm: true, url: () => "https://html5.gamemonetize.co/5qhvx2qoqgchc4rs2f9glb4hjl3pta2i/" },
  { id: "driftAvenue", title: "Drift Avenue", emoji: "💨", cat: "racing", desc: "Slide through city corners in style.", tags: "drift car city racing", art: "linear-gradient(135deg,#a855f7,#0f172a)", gm: true, url: () => "https://html5.gamemonetize.co/rb29hurbiv0j9piozr3jt2ixzwvqdid3/" },
  { id: "glowRush", title: "Glow Rush Racing", emoji: "🌈", cat: "racing", desc: "Neon racing on glowing tracks.", tags: "neon racing car glow", art: "linear-gradient(135deg,#22d3ee,#7c3aed)", gm: true, url: () => "https://html5.gamemonetize.co/peia5fcrf71ka2j28sn0ssdze9pv39id/" },
  { id: "urbanParking", title: "Urban Car Parking Simulator", emoji: "🅿️", cat: "racing", desc: "Park perfectly in tight city spots.", tags: "parking car driving simulator", art: "linear-gradient(135deg,#64748b,#0f172a)", gm: true, url: () => "https://html5.gamemonetize.co/t6le92yq8rw4sxgtuyyrcoc0w9c1vvri/" },
  { id: "buggyRacing", title: "Offroad Buggy Racing", emoji: "🏜️", cat: "racing", desc: "Race buggies across rough off-road tracks.", tags: "buggy offroad racing 3d", art: "linear-gradient(135deg,#d97706,#78350f)", gm: true, url: () => "https://html5.gamemonetize.co/23xbhs0jaj7koh8htbjzj4ypsttobflm/" },
  { id: "miniTennis", title: "3D Mini Tennis", emoji: "🎾", cat: "sports", desc: "Quick 3D tennis rallies.", tags: "tennis 3d racket", art: "linear-gradient(135deg,#a3e635,#14532d)", gm: true, url: () => "https://html5.gamemonetize.co/18gh8vzgkk1xhfy4y2t6c1vbifnaki1p/" },
  { id: "unmatchedBasketball", title: "Unmatched Basketball", emoji: "🏀", cat: "sports", desc: "Arcade basketball shootouts.", tags: "basketball hoops shooting", art: "linear-gradient(135deg,#fb923c,#7c2d12)", gm: true, url: () => "https://html5.gamemonetize.co/xhl2lk2hxs2soe7b7hy8dwq6q33oacyk/" },
  { id: "miniBoxing", title: "Mini Boxing 2", emoji: "🥊", cat: "sports", desc: "Punch, dodge and knock out your rival.", tags: "boxing fight punch", art: "linear-gradient(135deg,#ef4444,#450a0a)", gm: true, url: () => "https://html5.gamemonetize.co/1iut61wa2wz4skloujgqnh2co6tfprco/" },
  { id: "blockyHoops", title: "Blocky Hoops", emoji: "🏀", cat: "sports", desc: "Blocky basketball dunks and buckets.", tags: "basketball blocky hoops", art: "linear-gradient(135deg,#f59e0b,#1e3a8a)", gm: true, url: () => "https://html5.gamemonetize.co/grr0z08q5tljndw6zhl633oh71lz78c9/" },
  { id: "leisureGolf", title: "Leisure Golf", emoji: "⛳", cat: "sports", desc: "Relaxed mini golf courses.", tags: "golf mini putt", art: "linear-gradient(135deg,#4ade80,#065f46)", gm: true, url: () => "https://html5.gamemonetize.co/am9japtv0hgdvixrjcpu5upg2g1r0prf/" },
  { id: "rocketCarFootball", title: "Rocket Car Football Championship", emoji: "🚀", cat: "sports", desc: "Rocket-powered car football.", tags: "car soccer football rocket", art: "linear-gradient(135deg,#3b82f6,#f97316)", gm: true, url: () => "https://html5.gamemonetize.co/igh20c17cjmwac7n1k127u0q815az4vz/" },
  { id: "goalGuard", title: "Goal Guard", emoji: "🧤", cat: "sports", desc: "Be the keeper and stop every shot.", tags: "goalkeeper soccer football save", art: "linear-gradient(135deg,#22c55e,#0f172a)", gm: true, url: () => "https://html5.gamemonetize.co/isr8dxg1f3ex7gd4xpiwi47uadspdtia/" },
  { id: "stickmanBow", title: "Stickman Bow Clash", emoji: "🏹", cat: "action", desc: "Stickman archery duels.", tags: "stickman bow archer duel", art: "linear-gradient(135deg,#94a3b8,#1e293b)", gm: true, url: () => "https://html5.gamemonetize.co/wngibx4vgc8ssxw714drc45wmfjccsis/" },
  { id: "archerClash", title: "Archer Clash", emoji: "🎯", cat: "action", desc: "Aim, shoot and outlast rival archers.", tags: "archer bow arrows stickman", art: "linear-gradient(135deg,#eab308,#3f2a14)", gm: true, url: () => "https://html5.gamemonetize.co/ae4ybpolgwsf0umxkifezlsdhp7x7nfx/" },
  { id: "dashSlash", title: "Dash & Slash", emoji: "🗡️", cat: "action", desc: "Dash through enemies with your blade.", tags: "stickman ninja sword", art: "linear-gradient(135deg,#f43f5e,#1e1b4b)", gm: true, url: () => "https://html5.gamemonetize.co/56wzq0cuv3c4ryszun8e7zbi5ryy158o/" },
  { id: "kingdomTD", title: "Kingdom Tower Defense 3D", emoji: "🏰", cat: "action", desc: "Build towers and defend your kingdom.", tags: "tower defense strategy castle", art: "linear-gradient(135deg,#8b5cf6,#14532d)", gm: true, url: () => "https://html5.gamemonetize.co/lvmv1ww2qpref5cj2pr12q1gahayry26/" },
  { id: "teleportBlade", title: "Teleport Blade: Ninja Strike", emoji: "🥷", cat: "action", desc: "Teleport and strike as a ninja.", tags: "ninja sword teleport", art: "linear-gradient(135deg,#0ea5e9,#111827)", gm: true, url: () => "https://html5.gamemonetize.co/imnoige3vyg79yslpzh8qhgayys9bh3y/" },
  { id: "hexaBlast", title: "Hexa Blast: Block Puzzle", emoji: "⬢", cat: "puzzle", desc: "Fit hex pieces and clear lines.", tags: "hexa block puzzle", art: "linear-gradient(135deg,#ec4899,#6366f1)", gm: true, url: () => "https://html5.gamemonetize.co/e0it3lkul0nu23v7uzr4dwjhbxpb3ugk/" },
  { id: "bumperLogic", title: "Bumper Logic: Dynamic Parking", emoji: "🚘", cat: "puzzle", desc: "Slide cars out of the jammed lot.", tags: "parking jam puzzle logic", art: "linear-gradient(135deg,#facc15,#2563eb)", gm: true, url: () => "https://html5.gamemonetize.co/8ckfx18bbmasvpi8zo1hga7flxrv67lx/" },
  { id: "tankpocalypse", title: "Tankpocalypse", emoji: "🛡️", cat: "action", desc: "Tank battles against waves of enemies.", tags: "tank shooter battle", art: "linear-gradient(135deg,#4d7c0f,#1c1917)", gm: true, url: () => "https://html5.gamemonetize.co/tenh1t2ebksh1cqxzjoebkfha9zespsp/" },
  { id: "neonPingPong", title: "Neon Ping Pong", emoji: "🏓", cat: "sports", desc: "Glowing ping pong matches.", tags: "ping pong table tennis neon", art: "linear-gradient(135deg,#06b6d4,#9333ea)", gm: true, url: () => "https://html5.gamemonetize.co/r4v95rc6m6gypa5pgwwdune2jngh6i4p/" },
  { id: "crazyTableTennis", title: "Crazy Table Tennis", emoji: "🏓", cat: "sports", desc: "Wild table tennis rallies.", tags: "ping pong table tennis", art: "linear-gradient(135deg,#2563eb,#dc2626)", gm: true, url: () => "https://html5.gamemonetize.co/thohtjto3vc4it861rc4h0j4lvzfqyqh/" },
  { id: "pool2d", title: "8 Ball Pool 2D", emoji: "🎱", cat: "sports", desc: "Classic 8 ball pool.", tags: "pool billiards 8 ball", art: "linear-gradient(135deg,#15803d,#022c22)", gm: true, url: () => "https://html5.gamemonetize.co/y6a1aleruzcehw6bbaxxblkn41elfaqe/" }
];

// Embeds from GameDistribution (everything not marked gm: true).
ALL_GAMES.forEach((g) => { if (!g.gm) g.gd = true; });

// Built-in games (registered by window.GG_BUILTIN in builtins.js, loaded below).
for (const g of window.GG_BUILTIN || []) {
  ALL_GAMES.push({ ...g, isNew: true, url: () => `/app/play.html?g=${encodeURIComponent(g.id)}` });
}

// GameDistribution games only run on websites registered in a GameDistribution
// publisher account; anywhere else they show a "not available here" page that
// sends players to another site. So they stay hidden until GameDistribution
// confirms this website is allowed (see checkGameDistribution below).
let gdAllowed = false;
let GAMES = ALL_GAMES.filter((g) => !g.gd);
const byId = Object.fromEntries(ALL_GAMES.map((g) => [g.id, g]));
const isVisible = (id) => !!byId[id] && (!byId[id].gd || gdAllowed);

// ---------- DOM ----------
const grid = document.querySelector("#game-grid");
const recentGrid = document.querySelector("#recent-grid");
const recentSection = document.querySelector("#recent-section");
const searchInput = document.querySelector("#game-search");
const filtersEl = document.querySelector("#game-filters");
const noResults = document.querySelector("#no-results");
const gridTitle = document.querySelector("#grid-title");
const gridCount = document.querySelector("#grid-count");
function paintCount() {
  document.querySelector("#library-count").textContent =
    `${GAMES.length} games to play right here. Search or pick a category.`;
}
paintCount();

let activeFilter = "all";

function card(game) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "game-card glass";
  el.dataset.game = game.id;
  el.setAttribute("aria-label", `Play ${game.title}`);

  const art = document.createElement("div");
  art.className = "game-art";
  art.style.setProperty("--art", game.art);
  if (game.isNew) {
    const badge = document.createElement("span");
    badge.className = "badge new";
    badge.textContent = "gg original";
    art.append(badge);
  }
  const emoji = document.createElement("span");
  emoji.className = "emoji";
  emoji.textContent = game.emoji;
  art.append(emoji);

  const info = document.createElement("div");
  info.className = "game-info";
  const h3 = document.createElement("h3");
  h3.textContent = game.title;
  const p = document.createElement("p");
  p.textContent = game.desc;
  info.append(h3, p);

  el.append(art, info);
  el.addEventListener("click", () => openGame(game.id));
  return el;
}

function renderFilters() {
  filtersEl.replaceChildren();
  for (const c of CATEGORIES) {
    const n = c.id === "all" ? GAMES.length : GAMES.filter((g) => g.cat === c.id).length;
    if (n === 0) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.filter = c.id;
    b.setAttribute("aria-pressed", String(c.id === activeFilter));
    b.textContent = c.label;
    const count = document.createElement("span");
    count.className = "count";
    count.textContent = n;
    b.append(count);
    b.addEventListener("click", () => {
      activeFilter = c.id;
      renderFilters();
      renderGrid();
    });
    filtersEl.append(b);
  }
}

function renderGrid() {
  const q = searchInput.value.toLowerCase().trim();
  const list = GAMES.filter((g) => {
    const inCat = activeFilter === "all" || g.cat === activeFilter;
    const hay = `${g.title} ${g.tags} ${g.desc} ${g.cat}`.toLowerCase();
    return inCat && (!q || q.split(/\s+/).every((w) => hay.includes(w)));
  });
  grid.replaceChildren(...list.map(card));
  noResults.hidden = list.length !== 0;
  const cat = CATEGORIES.find((c) => c.id === activeFilter);
  gridTitle.textContent = q ? `Results for “${searchInput.value.trim()}”` : activeFilter === "all" ? "All games" : cat.label;
  gridCount.textContent = `${list.length} game${list.length === 1 ? "" : "s"}`;
  renderRecent(q);
}

// ---------- Recently played ----------
const RECENT_KEY = "ggmath.recent";
function getRecent() {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter(isVisible);
  } catch {
    return [];
  }
}
function addRecent(id) {
  const list = [id, ...getRecent().filter((x) => x !== id)].slice(0, 6);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}
function renderRecent(q) {
  const recent = getRecent();
  const show = !q && activeFilter === "all" && recent.length > 0;
  recentSection.hidden = !show;
  if (show) recentGrid.replaceChildren(...recent.map((id) => card(byId[id])));
}

searchInput.addEventListener("input", renderGrid);

// ---------- Player ----------
const player = document.querySelector("#game-player");
const frame = document.querySelector("#game-frame");
const playerTitle = document.querySelector("#player-title");
const frameContainer = document.querySelector(".game-frame-container");
let current = null;
let lastFocus = null;

function openGame(id) {
  if (!isVisible(id)) return;
  const game = byId[id];
  current = game;
  lastFocus = document.activeElement;
  playerTitle.textContent = game.title;
  frame.src = game.url();
  player.hidden = false;
  document.body.classList.add("no-scroll");
  addRecent(id);
  history.replaceState(null, "", `#${id}`);
  frame.focus();
}

function closeGame() {
  if (player.hidden) return;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  frame.src = "about:blank";
  player.hidden = true;
  current = null;
  document.body.classList.remove("no-scroll");
  history.replaceState(null, "", location.pathname);
  renderRecent(searchInput.value.trim());
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}

document.querySelector("#close-game").addEventListener("click", closeGame);
document.querySelector("#reload-game").addEventListener("click", () => {
  if (current) frame.src = current.url();
  frame.focus();
});
document.querySelector("#fullscreen-game").addEventListener("click", () => {
  if (frameContainer.requestFullscreen) frameContainer.requestFullscreen().catch(() => {});
  frame.focus();
});
player.addEventListener("click", (e) => { if (e.target === player) closeGame(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !document.fullscreenElement) closeGame();
});
// Built-in games ask to close themselves (Esc inside the game frame).
window.addEventListener("message", (e) => {
  if (e.origin === location.origin && e.data === "gg:close") closeGame();
});

renderFilters();
renderGrid();

// Open a game straight from a link like /games#snake
const fromHash = decodeURIComponent(location.hash.slice(1));
if (isVisible(fromHash)) openGame(fromHash);

// Ask GameDistribution whether this website may run its games (the same check
// their game loader makes). If yes, show those games too.
async function checkGameDistribution() {
  const probe = "5b0abd4c0faa4f5eb190a9a16d5a1b4c"; // Moto X3M
  try {
    const url = `https://game.api.gamedistribution.com/game/v4/get/${probe}/?domain=${encodeURIComponent(location.hostname)}&v=1.15.2&localTime=${new Date().getHours()}`;
    const res = await fetch(url, { credentials: "omit" });
    const game = (await res.json())?.result?.game;
    const allowed = !!game && game.dmain !== false && !(game.bloc_gard && game.bloc_gard.enabled);
    if (!allowed) return;
    gdAllowed = true;
    GAMES = ALL_GAMES.slice();
    paintCount();
    renderFilters();
    renderGrid();
    if (player.hidden && byId[fromHash]?.gd) openGame(fromHash);
  } catch {
    // Network error or blocked request: keep showing only the built-in games.
  }
}
checkGameDistribution();
