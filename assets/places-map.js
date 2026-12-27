"use strict";
/* SCHEMATIC map coordinates for the 60 NT places (US-032). Positions show
   RELATIVE geography only — not scale, not exact archaeological sites.
   viewBox 0 0 1000 700, x grows east, y grows south (north is up).
   Fields: [name (must match NTApp.PLACES), x, y, region, labelAnchor, shortLabel?].
   Anchors: n/s/e/w/ne/nw/se/sw = where the label sits relative to its dot. */
window.NTApp = window.NTApp || {};
NTApp.PLACE_MAP_REGIONS = ["Galilee", "Samaria", "Judea & Jordan", "Jerusalem area",
  "Levant coast & Syria", "Turkey & Asia", "Greece", "Italy & Rome", "Islands"];
NTApp.PLACE_COORDS = [
["Rome", 70, 80, "Italy & Rome", "e"],
["Rhegium / Puteoli", 105, 160, "Italy & Rome", "e", "Rhegium / Puteoli"],
["Sicily", 95, 198, "Italy & Rome", "w"],
["Syracuse", 138, 228, "Italy & Rome", "e"],
["Malta", 168, 302, "Italy & Rome", "e"],
["Philippi", 228, 105, "Greece", "e"],
["Thessalonica", 205, 150, "Greece", "w"],
["Berea", 180, 182, "Greece", "w"],
["Athens", 218, 235, "Greece", "e"],
["Corinth", 180, 270, "Greece", "w"],
["Cenchreae", 214, 280, "Greece", "e"],
["Crete", 238, 350, "Greece", "s"],
["Troas", 338, 115, "Turkey & Asia", "n"],
["Pergamum", 328, 155, "Turkey & Asia", "w"],
["Thyatira", 362, 175, "Turkey & Asia", "e"],
["Smyrna", 335, 212, "Turkey & Asia", "w"],
["Ephesus", 350, 247, "Turkey & Asia", "w"],
["Sardis", 392, 218, "Turkey & Asia", "n"],
["Philadelphia (Lydia)", 422, 242, "Turkey & Asia", "e", "Philadelphia"],
["Laodicea", 412, 278, "Turkey & Asia", "s"],
["Colossae", 448, 288, "Turkey & Asia", "e"],
["Miletus", 365, 288, "Turkey & Asia", "w"],
["Patmos", 315, 288, "Turkey & Asia", "w"],
["Iconium", 505, 255, "Turkey & Asia", "n"],
["Lystra", 528, 288, "Turkey & Asia", "e"],
["Tarsus", 565, 235, "Turkey & Asia", "n"],
["Paphos", 452, 375, "Islands", "w"],
["Cyprus", 498, 362, "Islands", "n"],
["Damascus", 655, 162, "Levant coast & Syria", "e"],
["Antioch (Syria)", 600, 238, "Levant coast & Syria", "n", "Antioch"],
["Caesarea Maritima", 545, 335, "Levant coast & Syria", "w"],
["Joppa (Jaffa)", 538, 378, "Levant coast & Syria", "w", "Joppa"],
["Caesarea Philippi", 592, 198, "Galilee", "n"],
["Bethsaida", 640, 232, "Galilee", "e"],
["Capernaum", 598, 240, "Galilee", "w"],
["Mount of Beatitudes area", 586, 260, "Galilee", "w", "Mt. of Beatitudes"],
["Sea of Galilee (Tiberias)", 622, 262, "Galilee", "s", "Sea of Galilee"],
["Cana", 568, 250, "Galilee", "w"],
["Nazareth", 558, 275, "Galilee", "w"],
["Nain", 582, 292, "Galilee", "s"],
["Gerasenes / Gadarenes", 665, 258, "Galilee", "e", "Gerasenes"],
["Decapolis", 682, 308, "Galilee", "e"],
["Jordan River", 635, 322, "Judea & Jordan", "e"],
["Samaria (region)", 550, 352, "Samaria", "w", "Samaria"],
["Sychar / Jacob's Well", 588, 332, "Samaria", "e", "Sychar"],
["Bethabara / Aenon (possible)", 648, 398, "Judea & Jordan", "e", "Bethabara / Aenon"],
["Garden Tomb area", 582, 406, "Jerusalem area", "w", "Garden Tomb"],
["Golgotha", 580, 421, "Jerusalem area", "n"],
["Jerusalem", 588, 434, "Jerusalem area", "w"],
["Temple Mount / Temple", 602, 431, "Jerusalem area", "s", "Temple Mount"],
["Gethsemane", 620, 440, "Jerusalem area", "e"],
["Mount of Olives", 640, 444, "Jerusalem area", "e"],
["Bethphage", 655, 461, "Jerusalem area", "e"],
["Kidron Valley", 610, 455, "Jerusalem area", "s"],
["Bethany", 672, 450, "Jerusalem area", "e"],
["Emmaus", 546, 440, "Jerusalem area", "w"],
["Valley of Hinnom (Gehenna)", 568, 460, "Jerusalem area", "w", "Valley of Hinnom"],
["Bethlehem", 565, 488, "Jerusalem area", "w"],
["Jericho", 640, 470, "Judea & Jordan", "e"],
["Wilderness of Judea", 595, 500, "Judea & Jordan", "s"]
];
/* Region bands drawn under the dots: [label, x, y, w, h, labelX, labelY]. */
NTApp.MAP_BANDS = [
["GALILEE", 515, 165, 205, 155, 532, 185],
["DECAPOLIS (east of Jordan)", 640, 225, 105, 125, 692, 242],
["SAMARIA", 520, 322, 180, 78, 532, 342],
["JUDEA", 520, 400, 220, 140, 532, 420],
["COASTAL PLAIN", 500, 320, 48, 210, 524, 500]
];
NTApp.MAP_ROUTES = {
  jesus: ["Nazareth", "Cana", "Capernaum", "Bethsaida", "Sea of Galilee (Tiberias)",
    "Gerasenes / Gadarenes", "Caesarea Philippi", "Decapolis", "Sychar / Jacob's Well",
    "Jericho", "Bethany", "Jerusalem"],
  paul: ["Damascus", "Antioch (Syria)", "Tarsus", "Iconium", "Lystra", "Ephesus",
    "Troas", "Philippi", "Thessalonica", "Berea", "Athens", "Corinth", "Cenchreae",
    "Ephesus", "Miletus", "Malta", "Syracuse", "Rhegium / Puteoli", "Rome"]
};
