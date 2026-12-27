"use strict";
/* US-040: Matthew 1 / Luke 3 genealogy harmonisation guide (original wording, offline).
   NTApp.GENEALOGY_GUIDE: title, intro, rows = side-by-side name comparisons
   (person, matt = Matthew 1 span, luke = Luke 3 span, n = shared/divergent note),
   approaches = harmonisation proposals presented even-handedly, no verdict.
   Helper: NTApp.genealogyHtml(weekKey) with "MAT" or "LUK" returns an escaped
   guide card whose table leads with that account's column. */
window.NTApp = window.NTApp || {};
NTApp.GENEALOGY_GUIDE = {
  title: "Two genealogies of Jesus: Matthew 1 and Luke 3",
  intro: "Matthew opens by tracing Jesus forward from Abraham to Joseph, and Luke traces him backward from Joseph to Adam and God. The two lists share the Abraham-to-David trunk, then take different sons of David and mostly different names after the exile. Read side by side, the differences show each Evangelist shaping the same ancestry for his own opening claim about Jesus.",
  rows: [
    { person: "Abraham", matt: "Matthew 1:1-2", luke: "Luke 3:34-38 (line continues past Abraham)", n: "Both accounts share the Abraham-to-David trunk, Luke listing it in reverse (Luke 3:32-34 to Matthew 1:2-6), though Luke has Sala where Matthew has Salmon and inserts Admin and Arni between Amminadab and Hezron (Luke 3:32-33)." },
    { person: "Tamar, Rahab and Ruth", matt: "Matthew 1:3-5", luke: "Luke 3:32-33 (mothers not named)", n: "Matthew names Tamar (Matthew 1:3), Rahab and Ruth (Matthew 1:5) at points where the male line continues, while Luke's reverse chain names no mothers in this stretch." },
    { person: "David", matt: "Matthew 1:6", luke: "Luke 3:31-32", n: "Both lines reach David, Matthew calling him David the king (Matthew 1:6) at the hinge of his first fourteen generations (Matthew 1:17), Luke placing him after Nathan in the upward chain (Luke 3:31)." },
    { person: "Solomon and Nathan, sons of David", matt: "Matthew 1:6-7 (via Solomon)", luke: "Luke 3:31 (via Nathan)", n: "First named divergence: Matthew continues through Solomon (Matthew 1:6-7) while Luke continues through Nathan (Luke 3:31), two different sons of David." },
    { person: "Solomon to Jeconiah, the royal line", matt: "Matthew 1:7-11", luke: "Luke 3:31 (no royal succession list)", n: "Matthew lists the intervening kings down to Josiah and Jeconiah (Matthew 1:7-11); Luke's Nathan branch gives no king list, so the royal succession is absent there." },
    { person: "Jeconiah and Shealtiel", matt: "Matthew 1:11-12", luke: "Luke 3:27 (Shealtiel son of Neri)", n: "Named divergence: Matthew makes Shealtiel the son of Jeconiah at the exile (Matthew 1:11-12), while Luke makes Shealtiel son of Neri in Nathan's line (Luke 3:27)." },
    { person: "Zerubbabel", matt: "Matthew 1:12-13", luke: "Luke 3:27", n: "Both accounts include Zerubbabel with Shealtiel as his father (Matthew 1:12; Luke 3:27), a shared post-exile anchor even though Shealtiel's own father differs." },
    { person: "Zerubbabel to Joseph, the post-exile names", matt: "Matthew 1:13-16", luke: "Luke 3:23-27", n: "Named divergence: after Zerubbabel the lists mostly part, Matthew giving a short line to Jacob and Joseph (Matthew 1:13-16) and Luke a much longer reverse line through Heli to Neri (Luke 3:23-27)." },
    { person: "Joseph", matt: "Matthew 1:15-16 (son of Jacob)", luke: "Luke 3:23 (son of Heli)", n: "Matthew names Jacob as Joseph's father and Joseph as husband of Mary (Matthew 1:15-16); Luke calls Jesus the regarded son of Joseph, son of Heli (Luke 3:23)." },
    { person: "Mary and the five women", matt: "Matthew 1:3-6 (Tamar, Rahab, Ruth, Uriah's wife) and Matthew 1:16 (Mary)", luke: "Luke 3:23 (Mary not named in the chain)", n: "Matthew names five women: Tamar, Rahab, Ruth, Uriah's wife and Mary, while Luke's genealogy names none of them, introducing Jesus' ancestry without mentioning Mary (Luke 3:23)." },
    { person: "Matthew's three fourteens", matt: "Matthew 1:17", luke: "Luke 3:23-38 (no total given)", n: "Matthew claims fourteen generations in each of three stretches (Matthew 1:17), so his father-of chain selects and telescopes (for example Joram to Uzziah in Matthew 1:8), while Luke gives no count for his longer reverse list." },
    { person: "Adam, son of God", matt: "Matthew 1:1-2 (starts at Abraham)", luke: "Luke 3:34-38", n: "Luke extends past Abraham through Terah and Noah to Adam, son of God (Luke 3:34-38); Matthew instead starts with David and Abraham, son of David, son of Abraham (Matthew 1:1)." }
  ],
  approaches: [
    { t: "Legal heir line in Matthew, bloodline in Luke", n: "A longstanding harmonisation reads Matthew as Joseph's legal and royal succession through Solomon, securing Jesus' throne claim, and Luke as Mary's bloodline through Nathan, securing his Davidic descent by birth. Supporters point to Matthew calling Joseph husband of Mary in the chain (Matthew 1:16) and to Luke only saying Jesus was regarded as Joseph's son (Luke 3:23). Critics reply that Luke 3:23 most naturally continues Joseph to Heli, with Mary nowhere named in the chain." },
    { t: "Luke traces Mary through Heli", n: "A related proposal takes Heli as Mary's father, so that the son-of chain reaching Joseph in Luke 3:23 is read as Joseph son-in-law of Heli rather than Joseph son of Heli. Proponents argue this preserves a male-form chain for a maternal line, a common record-keeping shorthand. Critics ask why Luke would switch to a father-in-law without signalling it, since the wording otherwise matches the son-of pattern throughout." },
    { t: "A levirate marriage behind Joseph's two fathers", n: "Following an idea reported from Julius Africanus in antiquity, some harmonists propose a levirate union in Joseph's family, making a child legally the son of a deceased brother while biologically the son of the brother who raised up the offspring. On this reading Jacob and Heli could both be Joseph's fathers in different senses (Matthew 1:15-16; Luke 3:23). Critics note that neither Gospel mentions a levirate union here, so the proposal supplies a mechanism the texts do not state." },
    { t: "Two Joseph lines for two purposes", n: "Other readers argue both lists trace Joseph himself: Matthew follows the royal line befitting a Gospel that opens with son of David, son of Abraham (Matthew 1:1), while Luke follows a Nathan branch befitting a Gospel that extends the ancestry to Adam and God (Luke 3:38). On this view the divergence is one of selection and purpose within Joseph's wider family rather than a second parent's line. Critics of this reading ask why the Gospels would preserve two different Joseph lines without explaining the difference." },
    { t: "Selective, telescoped genealogies", n: "Many readers note that ancient genealogies could omit names, and Matthew's own three fourteens require selection, since his chain passes directly from Joram to Uzziah (Matthew 1:8; Matthew 1:17). Luke likewise gives a long reverse list with no stated total (Luke 3:23-38). Readers who stress this convention expect gaps and differing selections rather than complete father-to-son registers." },
    { t: "The Jeconiah problem and its proposals", n: "Matthew routes the royal line through Jeconiah at the exile (Matthew 1:11-12), whose line posed a problem for later readers, while Luke routes Shealtiel through Neri instead (Luke 3:27). Proposals include reading Matthew as the legal succession despite Jeconiah and Luke as the bloodline that avoids him, or reading the difficulty as falling on Jeconiah's own generation rather than his descendants. Each proposal assigns the two lists different jobs, which is precisely what readers dispute." },
    { t: "Name variants in the shared trunk", n: "Small differences such as Sala for Salmon and the inserted Admin and Arni (Luke 3:32-33; Matthew 1:4) are often explained as alternate name forms or transmission differences between copies. Proponents note both accounts still preserve the same Abraham-to-David backbone in reverse order. Others treat even these variants as signs that each Evangelist shaped the list he received for his own opening argument." }
  ]
};
function genEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function genChip(s) {
  if (!NTApp.refChip) return genEsc(s);
  var str = String(s || "");
  var parts = str.split(/\s+and\s+(?=\d)/);
  if (parts.length === 1) return NTApp.refChip(str);
  var book = (str.match(/^[A-Za-z ]+/) || [""])[0].trim();
  var tail = parts.slice(1).map(function (p) { return NTApp.refChip(book + " " + p); }).join(" ");
  return NTApp.refChip(parts[0]) + " " + tail;
}
NTApp.genealogyHtml = function (weekKey) {
  var key = String(weekKey || "").toUpperCase();
  if (key !== "MAT" && key !== "LUK") return "";
  var g = NTApp.GENEALOGY_GUIDE;
  var first = key === "MAT" ? ["Matthew 1", "matt"] : ["Luke 3", "luke"];
  var second = key === "MAT" ? ["Luke 3", "luke"] : ["Matthew 1", "matt"];
  var lead = key === "MAT" ? "Matthew's forward line, from Abraham to Jesus:" : "Luke's reverse line, from Jesus to God:";
  var h = "<details class='card' id='genealogyCard'><summary><b>" + genEsc(g.title) + "</b></summary>" +
    "<p class='muted'>" + genEsc(g.intro) + "</p>" +
    "<p><b>" + genEsc(lead) + "</b> both lines side by side.</p>" +
    "<div class='scrollx'><table><thead><tr><th scope='col'>Person</th><th scope='col'>" + genEsc(first[0]) + "</th><th scope='col'>" + genEsc(second[0]) + "</th><th scope='col'>Shared or divergent?</th></tr></thead><tbody>";
  (g.rows || []).forEach(function (r) {
    h += "<tr><th scope='row'>" + genEsc(r.person) + "</th><td>" + genChip(r[first[1]]) + "</td><td>" + genChip(r[second[1]]) + "</td><td>" + genEsc(r.n) + "</td></tr>";
  });
  h += "</tbody></table></div><h4>Ways readers have explained the differences</h4><ul>";
  (g.approaches || []).forEach(function (a) {
    h += "<li><b>" + genEsc(a.t) + ".</b> " + genEsc(a.n) + "</li>";
  });
  return h + "</ul></details>";
};
