"use strict";
/* Gospel parallels: same episode across the four Gospels. First reference in each cell links to the reader. */
window.NTApp = window.NTApp || {};
function firstRefLink(text) {
  return NTApp.refChip(text);
}
NTApp.renderParallels = function () {
  var el = document.getElementById("view-parallels");
  var h = "<h2 tabindex='-1'>Same Jesus, four portraits</h2>" +
    "<p class='muted'>Matthew, Mark and Luke are the Synoptic Gospels ('seen together'): overlapping scenes, different arrangement. John is the most different: long teaching talks, few repeated scenes. Tap any reference to open that passage.</p>" +
    "<div class='card scrollx'><table class='wide'><tr><th>Episode</th><th>Matthew</th><th>Mark</th><th>Luke</th><th>John</th></tr>";
  NTApp.PARALLELS.forEach(function (r) {
    h += "<tr><td><b>" + NTApp.esc(r[0]) + "</b></td><td>" + firstRefLink(r[1]) + "</td><td>" +
      firstRefLink(r[2]) + "</td><td>" + firstRefLink(r[3]) + "</td><td>" + firstRefLink(r[4]) + "</td></tr>";
  });
  h += "</table></div>" +
    "<div class='card'><h3>How to use this</h3>" +
    "<p>Pick one episode, read it in two Gospels side by side, and ask: what does this writer emphasize that the other leaves out? Example: Matthew's Sermon on the Mount (5-7) is Jesus as Moses-like lawgiver; Luke's Sermon on the Plain (6:20-49) stresses blessings for the poor. Luke alone gives the Good Samaritan (10:25-37) and the Prodigal Son (15:11-32). John alone gives the wedding at Cana (2:1-11), Nicodemus at night (3:1-21) and the foot washing (13:1-20).</p>" +
    "<p class='muted'>A fuller harmony (episode-by-episode verse alignment) is a big data project; this table is the map, and the Read tab has every passage.</p></div>";
  el.innerHTML = h;
  NTApp.wireOpenChips(el);
};
