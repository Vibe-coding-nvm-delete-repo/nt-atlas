"use strict";
/* US-007: visual argument outlines (original wording). Keys: book id.
   Node: {h: heading, r: ref text, n: one-line plain note, kids: [node]}.
   Detailed for Romans, Hebrews, 1 Corinthians and John; compact skeletons
   for Acts and the remaining epistles. Node order follows the text order. */
window.NTApp = window.NTApp || {};
NTApp.OUTLINES = {
ROM: [
  { h: "The letter thesis", r: "Romans 1:1-7", n: "Paul names his calling and greets a church he longs to visit.", kids: [
    { h: "Gospel for every nation", r: "Romans 1:8-15", n: "He is eager to preach in Rome as he has among other peoples." },
    { h: "The theme verse", r: "Romans 1:16-17", n: "The gospel is God's saving power; righteousness is revealed and received by faith." }
  ] },
  { h: "All are guilty", r: "Romans 1:18-3:20", n: "Wrath falls on Jew and Gentile alike; no one can plead innocence.", kids: [
    { h: "Wrath revealed", r: "Romans 1:18-32", n: "Suppressing the truth leads to corrupt worship and disordered life." },
    { h: "No excuse for the judge", r: "Romans 2:1-16", n: "Those who condemn others stand under the same judgement." },
    { h: "Circumcision is not enough", r: "Romans 2:17-29", n: "Outward badge without obedience does not make a person right with God." },
    { h: "What advantage the Jew?", r: "Romans 3:1-8", n: "Much in every way; God is true though everyone were a liar - the objection answered." },
    { h: "All under sin", r: "Romans 3:9-20", n: "Scripture sums up the verdict: every mouth stopped, the world accountable." }
  ] },
  { h: "Righteousness given, not earned", r: "Romans 3:21-5:21", n: "God justifies by faith in Christ, shown first in Abraham.", kids: [
    { h: "Revealed apart from law", r: "Romans 3:21-26", n: "God is just and the justifier through redemption in Christ Jesus." },
    { h: "Boasting excluded", r: "Romans 3:27-31", n: "Faith, not works of law, establishes the law's true aim." },
    { h: "Abraham believed", r: "Romans 4:1-12", n: "He was counted righteous before circumcision existed." },
    { h: "Promise through faith", r: "Romans 4:13-25", n: "The promise rests on righteousness by faith, for all Abraham's offspring." },
    { h: "Peace and hope", r: "Romans 5:1-11", n: "Justified people rejoice in hope, even in suffering." },
    { h: "Adam and Christ", r: "Romans 5:12-21", n: "One man's trespass brought death; Christ's gift brings life in abundance." }
  ] },
  { h: "New life in the Spirit", r: "Romans 6:1-8:39", n: "Grace frees people from sin's slavery, not for license.", kids: [
    { h: "Buried with Christ", r: "Romans 6:1-14", n: "Baptised into Christ's death, believers walk in newness of life." },
    { h: "Slaves to righteousness", r: "Romans 6:15-23", n: "Freed from sin, they now serve righteousness toward holiness." },
    { h: "Free from the law's sentence", r: "Romans 7:1-6", n: "Union with Christ releases believers from the law's condemning claim." },
    { h: "The inner conflict", r: "Romans 7:7-25", n: "Paul describes the war between delight in God's law and sin within." },
    { h: "No condemnation", r: "Romans 8:1-17", n: "The Spirit of life frees from condemnation and gives adoption." },
    { h: "Suffering toward glory", r: "Romans 8:18-30", n: "Creation groans, the Spirit intercedes, and God works all for good." },
    { h: "Nothing separates", r: "Romans 8:31-39", n: "Neither trouble nor powers can part believers from God's love in Christ." }
  ] },
  { h: "Israel and God's mercy", r: "Romans 9:1-11:36", n: "Israel's unbelief does not cancel God's promises; mercy remains God's way.", kids: [
    { h: "Grief for Israel", r: "Romans 9:1-5", n: "Paul voices sorrow over his own people and their covenant privileges." },
    { h: "Election by the caller", r: "Romans 9:6-13", n: "Isaac, not Ishmael, carries the promise; the elder serves the younger." },
    { h: "Mercy, not merit", r: "Romans 9:14-24", n: "God has mercy on whom he wills; vessels of mercy are prepared for glory." },
    { h: "A remnant foretold", r: "Romans 9:25-33", n: "Hosea and Isaiah promise a remnant saved through faith, not stumbling." },
    { h: "Righteousness by faith", r: "Romans 10:1-13", n: "Confessing Jesus and believing in the heart brings salvation to all." },
    { h: "The word must be heard", r: "Romans 10:14-21", n: "Faith comes by hearing; Israel heard, yet often refused." },
    { h: "A remnant today", r: "Romans 11:1-10", n: "God has not rejected his people; a remnant stands by grace." },
    { h: "Branches grafted in", r: "Romans 11:11-24", n: "Gentile believers are grafted in; unbelieving branches may be grafted again." },
    { h: "The mystery revealed", r: "Romans 11:25-32", n: "Hardening is partial until the fullness of the Gentiles comes in." },
    { h: "Doxology", r: "Romans 11:33-36", n: "Paul closes in wonder at the depth of God's riches and wisdom." }
  ] },
  { h: "Life offered together", r: "Romans 12:1-16:27", n: "Doctrine becomes a whole-life offering lived among others.", kids: [
    { h: "A living sacrifice", r: "Romans 12:1-2", n: "Bodies presented to God; minds renewed against the age's pattern." },
    { h: "One body, varied gifts", r: "Romans 12:3-8", n: "Each member uses differing gifts measured by faith." },
    { h: "Love in action", r: "Romans 12:9-21", n: "Sincere love blesses enemies and overcomes evil with good." },
    { h: "Serving earthly authority", r: "Romans 13:1-7", n: "Submission to governing authorities is presented as God's ordering." },
    { h: "Love fulfils the law", r: "Romans 13:8-14", n: "Owe no one anything except love; put on Christ Jesus." },
    { h: "Welcome the weak in faith", r: "Romans 14:1-15:13", n: "Strong and weak honour Christ alike without judging each other." },
    { h: "Paul's travel plans", r: "Romans 15:14-33", n: "He explains his ministry ambition and asks for prayer for the journey." },
    { h: "Greetings and a warning", r: "Romans 16:1-27", n: "Many named co-workers are greeted; dividers are to be avoided." }
  ] }
],
HEB: [
  { h: "A greater Son", r: "Hebrews 1:1-2:18", n: "God's final word is his Son, above angels yet made human.", kids: [
    { h: "God has spoken in his Son", r: "Hebrews 1:1-4", n: "The Son is heir of all, radiance of God's glory, who purifies sins." },
    { h: "Above the angels", r: "Hebrews 1:5-14", n: "Scripture addresses the Son as God enthroned, angels as servants." },
    { h: "Listen carefully", r: "Hebrews 2:1-4", n: "Drifting is the danger; the spoken word was confirmed by signs." },
    { h: "Crowned through suffering", r: "Hebrews 2:5-9", n: "Jesus tasted death for everyone and was crowned with glory." },
    { h: "Sharing our humanity", r: "Hebrews 2:10-18", n: "He became like his brothers to be a merciful high priest." }
  ] },
  { h: "Hold fast at the threshold", r: "Hebrews 3:1-4:16", n: "Moses was faithful in God's house; Jesus is worthy of more glory.", kids: [
    { h: "Greater than Moses", r: "Hebrews 3:1-6", n: "Moses served as a servant; the Son is over the house." },
    { h: "A rest still offered", r: "Hebrews 3:7-19", n: "Psalm 95 warns against hardening hearts and missing rest." },
    { h: "Enter the rest", r: "Hebrews 4:1-13", n: "God's word judges thoughts and exposes every heart." },
    { h: "Hold the confidence", r: "Hebrews 4:14-16", n: "A sympathetic great high priest invites bold approach to grace." }
  ] },
  { h: "A greater priesthood", r: "Hebrews 5:1-7:28", n: "Jesus is priest after Melchizedek's order, not Aaron's line.", kids: [
    { h: "A priest from among people", r: "Hebrews 5:1-10", n: "Priests are appointed to offer gifts; Jesus learned obedience through suffering." },
    { h: "Immature hearers", r: "Hebrews 5:11-6:12", n: "Dull hearing needs milk again, yet growth toward maturity is urged." },
    { h: "God's oath is sure", r: "Hebrews 6:13-20", n: "Two unchangeable things anchor hope, sure as an anchor for the soul." },
    { h: "After Melchizedek's pattern", r: "Hebrews 7:1-10", n: "The king of righteousness blessed Abraham, who paid him a tenth." },
    { h: "A better hope", r: "Hebrews 7:11-19", n: "Perfection did not come through Levi, so a new priesthood was needed." },
    { h: "A permanent priest", r: "Hebrews 7:20-28", n: "Jesus holds his priesthood permanently and always lives to intercede." }
  ] },
  { h: "A better covenant", r: "Hebrews 8:1-10:18", n: "The new covenant replaces the shadow sanctuary with reality in Christ.", kids: [
    { h: "A heavenly sanctuary", r: "Hebrews 8:1-6", n: "Christ ministers in the true tabernacle of which earthly tents were copies." },
    { h: "A new covenant promised", r: "Hebrews 8:7-13", n: "Jeremiah promises God's laws on hearts, not a repeated old arrangement." },
    { h: "The old sanctuary's limits", r: "Hebrews 9:1-10", n: "Yearly rituals could not perfect the worshipper's conscience." },
    { h: "Blood once for all", r: "Hebrews 9:11-22", n: "Christ entered the holy place by his own blood, obtaining redemption." },
    { h: "Offered himself", r: "Hebrews 9:23-28", n: "He appeared once to put away sin, and will appear again to save." },
    { h: "Shadows give way", r: "Hebrews 10:1-10", n: "The law's shadow could not perfect; Christ's body was God's provided way." },
    { h: "Perfected forever", r: "Hebrews 10:11-18", n: "One offering perfects forever those being sanctified." }
  ] },
  { h: "Faith that endures", r: "Hebrews 10:19-12:29", n: "Confidence is held by drawing near, remembering, and running the race.", kids: [
    { h: "Draw near, hold fast", r: "Hebrews 10:19-25", n: "Enter by Christ's blood; spur one another to love and good works." },
    { h: "Do not drift back", r: "Hebrews 10:26-39", n: "Deliberate apostasy faces judgement; faith keeps hold of the soul." },
    { h: "Faith defined", r: "Hebrews 11:1-7", n: "Assurance of things hoped for; Abel, Enoch, and Noah believed unseen things." },
    { h: "Pilgrims trusting promises", r: "Hebrews 11:8-22", n: "Abraham, Sarah, Isaac, Jacob, and Joseph trusted beyond their lifetimes." },
    { h: "Moses chooses reproach", r: "Hebrews 11:23-28", n: "Moses refused Egypt's pleasures, seeing the invisible God." },
    { h: "By faith they crossed", r: "Hebrews 11:29-40", n: "Sea, walls, and witnesses; faith's people endured varied trials." },
    { h: "Run with endurance", r: "Hebrews 12:1-13", n: "Lay aside weights, fix eyes on Jesus, accept discipline as training." },
    { h: "An unshakable kingdom", r: "Hebrews 12:14-29", n: "Pursue holiness; the kingdom that cannot be shaken is being received." }
  ] },
  { h: "Everyday faithfulness", r: "Hebrews 13:1-25", n: "Love, purity, contentment, and confident prayer close the letter.", kids: [
    { h: "Love shown at home", r: "Hebrews 13:1-7", n: "Hospitality, visiting prisoners, pure marriage, and freedom from greed." },
    { h: "An unchanging Christ", r: "Hebrews 13:8-19", n: "Grace strengthens hearts; offer praise as the true sacrifices." },
    { h: "Grace and peace", r: "Hebrews 13:20-25", n: "The God of peace equips believers; greetings end the letter." }
  ] }
],
"1CO": [
  { h: "A divided church recalled to Christ", r: "1 Corinthians 1:10-4:21", n: "Factions lose their ground when the crucified Christ is remembered.", kids: [
    { h: "Quarrels named", r: "1 Corinthians 1:10-17", n: "Followers aligned by leaders are called back to baptism in Christ." },
    { h: "Wisdom or folly", r: "1 Corinthians 1:18-31", n: "God's foolishness is wiser than human wisdom; boasting is in the Lord." },
    { h: "Not eloquence", r: "1 Corinthians 2:1-16", n: "Paul's message rested on Spirit and power, not persuasive words." },
    { h: "One foundation", r: "1 Corinthians 3:1-23", n: "Planting and watering are God's work; builders answer for their building." },
    { h: "Stewards, not celebrities", r: "1 Corinthians 4:1-21", n: "Apostles are servants judged by the Lord, yet Paul urges imitation." }
  ] },
  { h: "Holiness and disputes", r: "1 Corinthians 5:1-7:40", n: "The church judges immorality inside while honouring marriage and singleness.", kids: [
    { h: "A scandal judged", r: "1 Corinthians 5:1-13", n: "Persistent immorality is removed so the community stays leaven-free." },
    { h: "Suits between believers", r: "1 Corinthians 6:1-11", n: "Disputes belong before the saints, not unbelieving courts." },
    { h: "Bodies belong to the Lord", r: "1 Corinthians 6:12-20", n: "Freedom without slavery to appetite; flee sexual immorality." },
    { h: "Marriage counsel", r: "1 Corinthians 7:1-24", n: "Mutual duty, mixed marriages, and contentment in one's calling." },
    { h: "Singleness and marriage", r: "1 Corinthians 7:25-40", n: "Undistracted devotion is commended, with freedom for both callings." }
  ] },
  { h: "Freedom used for others", r: "1 Corinthians 8:1-11:34", n: "Knowledge puffs up; love builds up in meals and worship.", kids: [
    { h: "Idol food", r: "1 Corinthians 8:1-13", n: "A weak conscience must not be wounded by another's freedom." },
    { h: "Paul's example", r: "1 Corinthians 9:1-27", n: "The apostle surrenders rights to win people without hindrance." },
    { h: "Warnings from Israel", r: "1 Corinthians 10:1-13", n: "Israel's escapes and falls warn against idolatry and presumption." },
    { h: "To God's glory", r: "1 Corinthians 10:14-11:1", n: "Table fellowship with Christ excludes fellowship with demons." },
    { h: "Worship order", r: "1 Corinthians 11:2-16", n: "Headship, prayer, and prophecy are ordered with mutual honour." },
    { h: "The Lord's Supper disordered", r: "1 Corinthians 11:17-34", n: "Self-test, wait for one another, and eat remembering the Lord." }
  ] },
  { h: "Gifts: one body, many graces", r: "1 Corinthians 12:1-31", n: "Different gifts come from the same Spirit for the common good.", kids: [
    { h: "Variety from one Spirit", r: "1 Corinthians 12:1-11", n: "Wisdom, faith, healings, and tongues are given as the Spirit wills." },
    { h: "Many members, one body", r: "1 Corinthians 12:12-27", n: "No member is unnecessary; weaker members deserve greater honour." },
    { h: "Ordered variety", r: "1 Corinthians 12:28-31", n: "Apostles, prophets, teachers, and helpers are placed in the body by God." }
  ] },
  { h: "Love, the greater way", r: "1 Corinthians 13:1-13", n: "Gifts without love gain nothing; love outlasts every gift.", kids: [
    { h: "Empty without love", r: "1 Corinthians 13:1-3", n: "Tongues, prophecy, knowledge, and even martyrdom profit nothing." },
    { h: "Love described", r: "1 Corinthians 13:4-7", n: "Patient, kind, truth-rejoicing love bears, believes, hopes, endures." },
    { h: "Love remains", r: "1 Corinthians 13:8-13", n: "Partial knowledge passes; faith, hope, and love remain, love greatest." }
  ] },
  { h: "Prophecy over noise", r: "1 Corinthians 14:1-40", n: "Tongues need interpretation; prophecy builds up the church intelligibly.", kids: [
    { h: "Seek prophecy", r: "1 Corinthians 14:1-5", n: "Prophecy strengthens and encourages; tongues build the speaker." },
    { h: "Intelligible words", r: "1 Corinthians 14:6-19", n: "Uninterpreted speech leaves the mind unfruitful; Paul speaks plainly." },
    { h: "Outsiders convinced", r: "1 Corinthians 14:20-25", n: "Mature minds and plain prophecy expose hearts, not confusion." },
    { h: "Orderly worship", r: "1 Corinthians 14:26-33", n: "Limited speakers, careful weighing; God is not a God of disorder." },
    { h: "Closing instruction", r: "1 Corinthians 14:34-40", n: "Decency and order govern the assembly; eagerly desire prophecy." }
  ] },
  { h: "The resurrection hope", r: "1 Corinthians 15:1-58", n: "The gospel Paul received stands or falls with Christ raised.", kids: [
    { h: "The gospel received", r: "1 Corinthians 15:1-11", n: "Christ died, was buried, and was raised; witnesses are named." },
    { h: "No resurrection, no hope", r: "1 Corinthians 15:12-19", n: "If the dead are not raised, faith is futile and preachers are false." },
    { h: "Firstfruits", r: "1 Corinthians 15:20-28", n: "Christ the firstfruits; all will be made alive at his coming." },
    { h: "Why be baptized for the dead?", r: "1 Corinthians 15:29-34", n: "Paul appeals to practice and danger: if the dead are not raised, why endure and why be moral only for this life?" },
    { h: "A raised body", r: "1 Corinthians 15:35-49", n: "Sown perishable, raised imperishable; the last Adam gives life." },
    { h: "Victory over death", r: "1 Corinthians 15:50-58", n: "Flesh and blood cannot inherit; death is swallowed up in victory." }
  ] },
  { h: "Collection and closing", r: "1 Corinthians 16:1-24", n: "Practical generosity and firm, loving leadership end the letter.", kids: [
    { h: "The collection plan", r: "1 Corinthians 16:1-12", n: "Weekly giving prepares the Jerusalem gift; Timothy is commended." },
    { h: "Stand firm in love", r: "1 Corinthians 16:13-18", n: "Be watchful and courageous; honour those who serve." },
    { h: "Greetings", r: "1 Corinthians 16:19-24", n: "Churches greet; love in Christ Jesus closes the letter." }
  ] }
],
JHN: [
  { h: "The Word becomes flesh", r: "John 1:1-18", n: "The eternal Word brings life and light, then dwells among us.", kids: [
    { h: "In the beginning", r: "John 1:1-5", n: "All things came to be through the Word, the light of people." },
    { h: "A witness sent", r: "John 1:6-13", n: "John the Baptist points beyond himself to children born of God." },
    { h: "Glory seen", r: "John 1:14-18", n: "Grace and truth arrive in the only Son from the Father." },
    { h: "The Lamb pointed out", r: "John 1:19-34", n: "John confesses Jesus as Lamb of God and the Spirit's chosen one." },
    { h: "First disciples called", r: "John 1:35-51", n: "Andrew, Peter, Philip, and Nathanael follow the Rabbi from Galilee." }
  ] },
  { h: "Signs gather followers", r: "John 2:1-4:54", n: "Early signs draw belief across Judea and Samaria toward Galilee.", kids: [
    { h: "Water became wine", r: "John 2:1-11", n: "At Cana, Jesus' first sign reveals his glory at a wedding." },
    { h: "Zeal for God's house", r: "John 2:13-22", n: "The temple cleared; his body, raised in three days, is the true temple." },
    { h: "Nicodemus at night", r: "John 2:23-3:21", n: "Born again from above; God so loved the world that he gave his Son." },
    { h: "The Samaritan woman", r: "John 4:4-42", n: "Living water, worship in Spirit and truth, a town believing." },
    { h: "A son healed at a word", r: "John 4:43-54", n: "An official trusts Jesus' word, the second Cana sign." }
  ] },
  { h: "Signs deepen the claim", r: "John 5:1-7:52", n: "Feeding and healing provoke words about the Son's authority.", kids: [
    { h: "Healing at Bethesda", r: "John 5:1-18", n: "A thirty-eight-year lame man walks; Sabbath controversy begins." },
    { h: "The Son does the Father's works", r: "John 5:19-47", n: "The Son gives life, judges, and is testified by Scripture." },
    { h: "Feeding five thousand", r: "John 6:1-15", n: "Barley loaves feed a crowd; people seek a bread-giving king." },
    { h: "Walking on the sea", r: "John 6:16-21", n: "Jesus comes to the boat in the night; fear turns to worship." },
    { h: "Bread of Life", r: "John 6:22-59", n: "Jesus calls himself the bread from heaven; eating means believing." },
    { h: "Many turn away", r: "John 6:60-71", n: "Hard teaching divides disciples; Peter confesses words of eternal life." },
    { h: "Unbelief among his brothers", r: "John 7:1-13", n: "Jesus delays, then teaches openly while crowds dispute his origin." },
    { h: "Teaching at the festival", r: "John 7:14-36", n: "His teaching divides opinions; attempts to seize him fail because his hour has not come." },
    { h: "Rivers of living water", r: "John 7:37-52", n: "On the festival's last day he promises the Spirit to believers." }
  ] },
  { h: "Light, Shepherd, and life raised", r: "John 7:53-12:50", n: "Claims sharpen: light of the world, the good shepherd, Lazarus raised.", kids: [
    { h: "A woman caught in adultery", r: "John 7:53-8:11", n: "Neither do I condemn you; go and sin no more (present in most manuscripts, absent from the earliest)." },
    { h: "Light of the world", r: "John 8:12-30", n: "Walking in his light escapes darkness; truth sets people free." },
    { h: "Freedom and slavery", r: "John 8:31-47", n: "Those who remain in his word are truly free; others serve sin." },
    { h: "Man born blind", r: "John 9:1-41", n: "Healing leads to worship while religious leaders harden." },
    { h: "The good shepherd", r: "John 10:1-21", n: "The shepherd knows his sheep and lays down his life for them." },
    { h: "Winter festival claim", r: "John 10:22-42", n: "I and the Father are one; many believe beyond the Jordan." },
    { h: "Lazarus raised", r: "John 11:1-44", n: "I am the resurrection and the life; tears precede the raising." },
    { h: "Anointing at Bethany", r: "John 12:1-8", n: "Mary pours costly perfume; Judas objects, Jesus defends her." },
    { h: "Into Jerusalem", r: "John 12:12-19", n: "Hosannas greet the King; the Pharisees despair of stopping him." },
    { h: "Light rejected, sum given", r: "John 12:20-50", n: "Greeks seek Jesus; a grain of wheat must fall and die." }
  ] },
  { h: "Glory through cross and resurrection", r: "John 13:1-21:25", n: "Foot washing, farewell words, cross, empty tomb, and restoration.", kids: [
    { h: "Feet washed, traitor named", r: "John 13:1-38", n: "Servant love is modelled; betrayal and denial are foretold." },
    { h: "The farewell discourse", r: "John 14:1-17:26", n: "Way, truth, vine, Advocate, and a prayer for all believers.", kids: [
      { h: "Way, truth, and life", r: "John 14:1-14", n: "Troubled hearts rest: Jesus is the way to the Father." },
      { h: "The vine and the world", r: "John 15:1-27", n: "Remain in the vine; the world will hate as it hated him." },
      { h: "Sorrow turned to joy", r: "John 16:1-33", n: "The Spirit comes; grief becomes joy in his name." },
      { h: "Prayer for believers", r: "John 17:1-26", n: "Jesus prays for glory, protection, unity, and future believers." }
    ] },
    { h: "Arrest and trials", r: "John 18:1-19:16", n: "Betrayal in a garden; Peter denies; Pilate hands Jesus over." },
    { h: "Crucified and buried", r: "John 19:17-42", n: "King of the Jews on the cross; Nicodemus and Joseph bury him." },
    { h: "Resurrection appearances", r: "John 20:1-29", n: "Empty tomb, Mary Magdalene, Thomas, and peace spoken repeatedly." },
    { h: "The book's purpose", r: "John 20:30-31", n: "Signs are written so readers may believe Jesus is the Christ." },
    { h: "Epilogue by the sea", r: "John 21:1-25", n: "Breakfast, Peter restored and commissioned, beloved disciple noted." }
  ] }
],
ACT: [
  { h: "Promise and outpouring", r: "Acts 1:1-2:47", n: "Witness begins in Jerusalem as the Spirit comes.", kids: [
    { h: "Ascension charge", r: "Acts 1:1-11", n: "You will receive power and be my witnesses to the ends of the earth." },
    { h: "A replacement chosen", r: "Acts 1:12-26", n: "Matthias joins the Twelve after prayer and casting lots." },
    { h: "Pentecost sermon", r: "Acts 2:1-41", n: "Tongues of fire; Peter explains Joel and preaches Christ raised." },
    { h: "Shared life", r: "Acts 2:42-47", n: "Teaching, fellowship, breaking bread, and prayers mark the church." }
  ] },
  { h: "Growth and resistance", r: "Acts 3:1-7:60", n: "Healing and bold speech meet councils, ending with Stephen.", kids: [
    { h: "Lame man healed", r: "Acts 3:1-10", n: "In Jesus' name Peter raises a beggar at the Beautiful Gate." },
    { h: "Solomon's Portico speech", r: "Acts 3:11-26", n: "God glorified his servant Jesus; repent and turn." },
    { h: "Before the council", r: "Acts 4:1-22", n: "Released apostles preach that salvation is in no other name." },
    { h: "Believers pray boldly", r: "Acts 4:23-31", n: "The shaken place fills with courage to speak God's word." },
    { h: "Sharing and warning", r: "Acts 4:32-5:16", n: "Goods shared; Ananias and Sapphira lie and die." },
    { h: "Threatened apostles", r: "Acts 5:17-42", n: "Beatings cannot stop teaching in Jesus' name." },
    { h: "Seven chosen to serve", r: "Acts 6:1-15", n: "Stephen and Philip join table service; Stephen is seized." },
    { h: "Stephen's speech and death", r: "Acts 7:1-60", n: "Israel's history retold; Stephen sees glory and forgives killers." }
  ] },
  { h: "Boundaries crossed", r: "Acts 8:1-12:25", n: "Samaria, an Ethiopian official, Cornelius, and Antioch open the way.", kids: [
    { h: "Samaria believes", r: "Acts 8:1-25", n: "Philip preaches Christ; Simon's magic money is rebuked." },
    { h: "Ethiopian official baptised", r: "Acts 8:26-40", n: "Isaiah explained on the Gaza road; baptism follows." },
    { h: "Saul converted", r: "Acts 9:1-31", n: "Blinded on the Damascus road, Saul becomes a preaching brother." },
    { h: "Cornelius and defence", r: "Acts 10:1-11:18", n: "A Gentile household receives the Spirit; Jerusalem hears the report." },
    { h: "Antioch sends Barnabas and Saul", r: "Acts 11:19-30", n: "Disciples first called Christians; famine relief is sent." },
    { h: "Peter freed from prison", r: "Acts 12:1-25", n: "Chains fall at prayer; Herod's pride ends in judgement." }
  ] },
  { h: "Journeys and council", r: "Acts 13:1-21:16", n: "Paul's missions span Cyprus to Ephesus under Jerusalem's decision.", kids: [
    { h: "First journey", r: "Acts 13:1-14:28", n: "Cyprus and Pisidian Antioch; synagogues and cities respond." },
    { h: "Jerusalem council", r: "Acts 15:1-35", n: "Gentiles are not burdened beyond the agreed abstinences." },
    { h: "Second journey", r: "Acts 15:36-18:22", n: "Macedonia, Athens, Corinth; Silas, Timothy, and Aquila join." },
    { h: "Third journey", r: "Acts 18:23-21:16", n: "Ephesus riots; Paul journeys toward Jerusalem despite warnings." }
  ] },
  { h: "To Rome in chains", r: "Acts 21:17-28:31", n: "Arrest, speeches, shipwreck, and preaching in Rome close Acts.", kids: [
    { h: "Paul arrested", r: "Acts 21:17-36", n: "Temple uproar; soldiers rescue Paul from the crowd." },
    { h: "Defence before rulers", r: "Acts 22:1-24:27", n: "Paul speaks to crowd, council, Felix, and Festus." },
    { h: "Before King Agrippa", r: "Acts 26:1-32", n: "His conversion story persuades toward faith, nearly says Agrippa." },
    { h: "Shipwreck and Malta", r: "Acts 27:1-28:10", n: "Storm, survival on Malta, healings on the island." },
    { h: "Preaching in Rome", r: "Acts 28:11-31", n: "Brothers greet Paul; he teaches Jews and all comers unhindered." }
  ] }
],
"2CO": [
  { h: "Comfort and reconciliation", r: "2 Corinthians 1:1-2:17", n: "God of all comfort restores the strained relationship.", kids: [ { h: "Comfort in suffering", r: "2 Corinthians 1:1-11", n: "Affliction in Asia deepens trust in God's rescue." }, { h: "Forgiveness restored", r: "2 Corinthians 2:1-17", n: "The offender is forgiven; Paul's integrity is transparent." } ] },
  { h: "A new-covenant ministry", r: "2 Corinthians 3:1-4:18", n: "Glory unveiled in Christ, treasure in jars of clay.", kids: [ { h: "Letters on hearts", r: "2 Corinthians 3:1-18", n: "The Spirit's ministry outshines Moses' fading glory." }, { h: "Treasure in clay jars", r: "2 Corinthians 4:1-18", n: "Weak apostles carry resurrection life; outward decay, inward renewal." } ] },
  { h: "Urgency and holiness", r: "2 Corinthians 5:1-7:16", n: "Reconciliation by Christ compels a changed life now.", kids: [ { h: "Ministry of reconciliation", r: "2 Corinthians 5:1-21", n: "Ambassadors urge, be reconciled to God; old things pass." }, { h: "Cleanse and repent", r: "2 Corinthians 6:14-7:16", n: "Separation from idolatry; Titus reports Corinthian repentance." } ] },
  { h: "The collection", r: "2 Corinthians 8:1-9:15", n: "Generosity proves love as grace proves itself in giving.", kids: [ { h: "Generous churches", r: "2 Corinthians 8:1-15", n: "Macedonia gives beyond means; collections are handled openly." }, { h: "Cheerful giving", r: "2 Corinthians 9:1-15", n: "God loves a cheerful giver; thanksgiving follows the gift." } ] },
  { h: "Paul defends himself", r: "2 Corinthians 10:1-13:14", n: "Authority is exercised gently, boasting only in weakness.", kids: [ { h: "Weapons not fleshly", r: "2 Corinthians 10:1-18", n: "Paul boasts in the Lord's measurements, not human credentials." }, { h: "False apostles exposed", r: "2 Corinthians 11:1-33", n: "Signs, suffering, and self-sacrifice mark the true apostle." }, { h: "Test yourselves", r: "2 Corinthians 13:1-14", n: "Examine yourselves; Paul concludes with grace and love." } ] }
],
GAL: [
  { h: "A gospel not from men", r: "Galatians 1:1-24", n: "Paul's apostleship and message come by revelation, not men.", kids: [ { h: "Another gospel", r: "Galatians 1:6-10", n: "Turning from Christ to law is a different gospel altogether." }, { h: "Called apart", r: "Galatians 1:11-24", n: "Paul recounts his calling and early independence." } ] },
  { h: "Agreement in Jerusalem", r: "Galatians 2:1-21", n: "Pillars add nothing; justification is by faith, not law works.", kids: [ { h: "Titus uncircumcised", r: "Galatians 2:1-10", n: "The Jerusalem leaders confirm Paul's gospel to Gentiles." }, { h: "Confronting Peter", r: "Galatians 2:11-21", n: "Withdrawal at Antioch is opposed; Christ lives in Paul." } ] },
  { h: "Faith like Abraham's", r: "Galatians 3:1-29", n: "The promise preceded the law by centuries.", kids: [ { h: "Spirit by hearing faith", r: "Galatians 3:1-14", n: "Abraham believed and it was credited; Christ bears the curse." }, { h: "Law as guardian", r: "Galatians 3:15-29", n: "The law was a guardian until faith came; all are Abraham's seed." } ] },
  { h: "Slaves and sons", r: "Galatians 4:1-31", n: "Hagar and Sarah picture two covenants and two freedoms.", kids: [ { h: "Heirs while children", r: "Galatians 4:1-11", n: "Sons under guardians await redemption's fullness." }, { h: "Two women, two covenants", r: "Galatians 4:21-31", n: "Sinai's slavery against Jerusalem above, the free woman." } ] },
  { h: "Spirit against flesh", r: "Galatians 5:1-6:18", n: "Freedom serves through love; the cross is the only boast.", kids: [ { h: "Walk by the Spirit", r: "Galatians 5:1-15", n: "Faith working through love; do not bite and devour." }, { h: "Fruit and burdens", r: "Galatians 5:16-6:10", n: "Fruit of the Spirit against fleshly works; restore gently, sow rightly." }, { h: "Boast in the cross", r: "Galatians 6:11-18", n: "Circumcision from rivals answered by the cross alone." } ] }
],
EPH: [
  { h: "Blessed before time", r: "Ephesians 1:1-23", n: "Every spiritual blessing is ours in Christ.", kids: [ { h: "Chosen and sealed", r: "Ephesians 1:3-14", n: "Adoption, redemption, inheritance, and the Spirit's seal." }, { h: "Prayer for insight", r: "Ephesians 1:15-23", n: "Eyes enlightened to hope, inheritance, and power." } ] },
  { h: "Made alive, made one", r: "Ephesians 2:1-22", n: "Dead sinners raised and two peoples reconciled.", kids: [ { h: "By grace through faith", r: "Ephesians 2:1-10", n: "Saved from death and disobedience; God's workmanship for good works." }, { h: "One new humanity", r: "Ephesians 2:11-22", n: "The dividing wall falls; both grow into a holy temple." } ] },
  { h: "The mystery revealed", r: "Ephesians 3:1-21", n: "Gentiles share the promise equally in Christ.", kids: [ { h: "Paul's stewardship", r: "Ephesians 3:1-13", n: "The unsearchable riches are made known through the church." }, { h: "Rooted in love", r: "Ephesians 3:14-21", n: "Prayer that Christ dwells in hearts through faith." } ] },
  { h: "Grow into Christ", r: "Ephesians 4:1-32", n: "Unity, gifted ministry, and a renewed mind.", kids: [ { h: "One body, many gifts", r: "Ephesians 4:1-16", n: "Lowly unity until all reach mature manhood." }, { h: "Put off the old man", r: "Ephesians 4:17-32", n: "Truthful speech, honest work, and kindness replace old ways." } ] },
  { h: "Walk in love and light", r: "Ephesians 5:1-6:9", n: "Love, purity, Spirit-filled worship, and honoured households.", kids: [ { h: "Light exposes darkness", r: "Ephesians 5:1-21", n: "Imitate God; awake, sing psalms, give thanks always." }, { h: "Households ordered", r: "Ephesians 5:22-6:9", n: "Wives and husbands, children and parents, slaves and masters." } ] },
  { h: "Stand in the armour", r: "Ephesians 6:10-24", n: "Belt, breastplate, gospel-shoes, shield, helmet, sword.", kids: [ { h: "Armour of God", r: "Ephesians 6:10-18", n: "Stand firm by truth, faith, salvation, word, and prayer." }, { h: "News and blessing", r: "Ephesians 6:19-24", n: "Tychicus reports; grace be with all who love Christ." } ] }
],
PHP: [
  { h: "Chains serve the gospel", r: "Philippians 1:1-30", n: "Imprisonment spreads Christ; to live is Christ.", kids: [ { h: "Thanksgiving and prayer", r: "Philippians 1:1-11", n: "Partnership from the first day; love abounding with knowledge." }, { h: "Christ or rivals", r: "Philippians 1:12-30", n: "Whether from envy or goodwill, Christ is preached." } ] },
  { h: "The mind of Christ", r: "Philippians 2:1-18", n: "Humility like Christ's shapes a united, shining church.", kids: [ { h: "Humble yourselves", r: "Philippians 2:1-11", n: "Emptying himself to death on a cross; God exalts him." }, { h: "Work out salvation", r: "Philippians 2:12-18", n: "Obey without grumbling; hold fast the word of life." } ] },
  { h: "Examples sent", r: "Philippians 2:19-30", n: "Timothy's tested character and Epaphroditus's near-death service.", kids: [] },
  { h: "No confidence in flesh", r: "Philippians 3:1-21", n: "Rubbish compared with knowing Christ and his resurrection.", kids: [ { h: "Gain counted loss", r: "Philippians 3:1-11", n: "Righteousness from God by faith, not law credentials." }, { h: "Press toward the goal", r: "Philippians 3:12-21", n: "Forget what lies behind; citizenship is in heaven." } ] },
  { h: "Rejoice and trust provision", r: "Philippians 4:1-23", n: "Gentleness, prayer, and contentment in plenty or need.", kids: [ { h: "Stand firm, rejoice", r: "Philippians 4:1-9", n: "Agree in the Lord; anxiety answered by prayer and peace." }, { h: "I have learned contentment", r: "Philippians 4:10-23", n: "Their gift is thanked; God will supply every need." } ] }
],
COL: [
  { h: "Thanksgiving and prayer", r: "Colossians 1:1-14", n: "Faith, love, and hope reported; prayer for wisdom.", kids: [ { h: "Faith and love heard", r: "Colossians 1:1-8", n: "Epaphras has told of their love in the Spirit." }, { h: "Filled with knowledge", r: "Colossians 1:9-14", n: "Walk worthily, strengthened and thankful to the Father." } ] },
  { h: "Christ supreme", r: "Colossians 1:15-23", n: "Image of God, firstborn, reconciler of all things.", kids: [ { h: "Head over all", r: "Colossians 1:15-20", n: "In him all fullness dwells; blood makes peace." }, { h: "Reconciled if you continue", r: "Colossians 1:21-23", n: "Holy and blameless if rooted in the faith heard." } ] },
  { h: "Ministry of the mystery", r: "Colossians 1:24-2:5", n: "Paul suffers for the church, presenting everyone mature.", kids: [] },
  { h: "Rooted in fullness", r: "Colossians 2:6-23", n: "No philosophy or rules add to Christ's fullness.", kids: [ { h: "Captive to philosophy", r: "Colossians 2:6-15", n: "Beware hollow deceit; the record of debt is cancelled." }, { h: "Free from regulations", r: "Colossians 2:16-23", n: "Food, festivals, angels: shadows, while substance is Christ." } ] },
  { h: "Set minds above", r: "Colossians 3:1-4:6", n: "New life renames daily conduct and speech.", kids: [ { h: "Put to death, put on", r: "Colossians 3:1-17", n: "Earthly members die; Christ-like virtues clothe the new self." }, { h: "Households and prayer", r: "Colossians 3:18-4:6", n: "Wives, husbands, children, fathers, slaves; watchful in prayer." } ] },
  { h: "Greetings and a remembered prisoner", r: "Colossians 4:7-18", n: "Tychicus reports; Onesimus greeted; Paul signs himself.", kids: [] }
],
"1TH": [
  { h: "Faith, love, hope observed", r: "1 Thessalonians 1:1-10", n: "Their conversion turned them from idols to God.", kids: [ { h: "Work of faith", r: "1 Thessalonians 1:2-5", n: "Thanksgiving for labour of love and steadfast hope." }, { h: "Imitators became models", r: "1 Thessalonians 1:6-10", n: "Affliction received with joy of the Holy Spirit." } ] },
  { h: "Ministry approved by God", r: "1 Thessalonians 2:1-12", n: "No flattery, greed, or empty praise marked their preaching.", kids: [] },
  { h: "Longing to visit", r: "1 Thessalonians 2:13-3:13", n: "Separation grieves; Timothy's report encourages.", kids: [ { h: "Glory and crown", r: "1 Thessalonians 2:13-20", n: "The church itself is Paul's hope and joy." }, { h: "Timothy sent and returned", r: "1 Thessalonians 3:1-13", n: "Faith under affliction steadies; love abounds at Christ's coming." } ] },
  { h: "Holy, hopeful living", r: "1 Thessalonians 4:1-12", n: "Sanctification and quiet work honour God.", kids: [] },
  { h: "Hope for the dead", r: "1 Thessalonians 4:13-5:11", n: "The dead in Christ rise; keep awake and sober.", kids: [ { h: "Those who have fallen asleep", r: "1 Thessalonians 4:13-18", n: "Grief with hope: the Lord descends, dead rise first." }, { h: "Day like a thief", r: "1 Thessalonians 5:1-11", n: "Sons of light watch; faith, love, hope are armour." } ] },
  { h: "Encouragement where it lands", r: "1 Thessalonians 5:12-28", n: "Respect leaders, test all, hold the good.", kids: [] }
],
"2TH": [
  { h: "Thanks under persecution", r: "2 Thessalonians 1:1-12", n: "Suffering now will be answered at Christ's revelation.", kids: [] },
  { h: "The day has not come", r: "2 Thessalonians 2:1-17", n: "Rebellion and the lawless one come first.", kids: [ { h: "Man of lawlessness", r: "2 Thessalonians 2:1-12", n: "A forged claim unsettles; restraint precedes revelation." }, { h: "Called to glory", r: "2 Thessalonians 2:13-17", n: "Stand firm in traditions taught; hearts encouraged." } ] },
  { h: "Work quietly, do not tire", r: "2 Thessalonians 3:1-18", n: "Idleness corrected; prayer and blessing close the letter.", kids: [] }
],
"1TI": [
  { h: "Guard sound teaching", r: "1 Timothy 1:1-20", n: "Myths and genealogies give way to love from a pure heart.", kids: [ { h: "Charge to Timothy", r: "1 Timothy 1:3-11", n: "Stay in Ephesus; law rightly used against lawlessness." }, { h: "Chief of sinners saved", r: "1 Timothy 1:12-20", n: "Paul's mercy models patience for all who believe." } ] },
  { h: "Prayer and church order", r: "1 Timothy 2:1-3:16", n: "Prayer for all, dignified worship, tested overseers and deacons.", kids: [ { h: "Pray for all people", r: "1 Timothy 2:1-7", n: "God wills all to be saved; one mediator, Christ Jesus." }, { h: "Overseers and deacons", r: "1 Timothy 3:1-13", n: "Character qualifications for household managers of God's church." }, { h: "Mystery of godliness", r: "1 Timothy 3:14-16", n: "The church upholds the truth: Christ manifested in flesh." } ] },
  { h: "Care for the household of faith", r: "1 Timothy 4:1-5:25", n: "Sound food and doctrine; widows and elders honoured justly.", kids: [ { h: "Train in godliness", r: "1 Timothy 4:1-16", n: "Reject myths; everything God created is good with thanksgiving." }, { h: "Widows and elders", r: "1 Timothy 5:1-25", n: "Real widows supported; elders paid double honour if worthy." } ] },
  { h: "Contentment and the good fight", r: "1 Timothy 6:1-21", n: "Godliness with contentment beats love of money.", kids: [ { h: "Slaves and masters", r: "1 Timothy 6:1-2", n: "Those under the yoke honour masters, especially believing ones." }, { h: "Flee, pursue, fight", r: "1 Timothy 6:3-21", n: "Riches deceive; pursue righteousness, keep the confession." } ] }
],
"2TI": [
  { h: "Fan the gift into flame", r: "2 Timothy 1:1-18", n: "Do not be ashamed; God gave a Spirit of power and love.", kids: [] },
  { h: "Soldier, athlete, farmer", r: "2 Timothy 2:1-26", n: "Endure hardship, handle the word rightly.", kids: [ { h: "Approved workman", r: "2 Timothy 2:14-19", n: "Avoid quarrels; God's foundation stands with his seal." }, { h: "A vessel for honour", r: "2 Timothy 2:20-26", n: "Flee youthful passions; gently correct opponents." } ] },
  { h: "Scripture God-breathed", r: "2 Timothy 3:1-17", n: "Perilous times come; Scripture equips for every good work.", kids: [] },
  { h: "Preach the word", r: "2 Timothy 4:1-22", n: "The charge before God and Christ's appearing.", kids: [ { h: "I have fought the fight", r: "2 Timothy 4:6-18", n: "Departure near; the Lord stood by Paul in defence." }, { h: "Come before winter", r: "2 Timothy 4:19-22", n: "Personal greetings; grace be with you all." } ] }
],
TIT: [
  { h: "Elders for every town", r: "Titus 1:1-16", n: "Crete's new churches need blameless overseers.", kids: [] },
  { h: "Teaching that fits sound doctrine", r: "Titus 2:1-15", n: "Older and younger believers adorn grace in daily life.", kids: [ { h: "Self-controlled households", r: "Titus 2:1-10", n: "Older men and women, wives, husbands, slaves: dignity in roles." }, { h: "Grace trains us", r: "Titus 2:11-15", n: "Salvation's grace teaches renunciation and eager good works." } ] },
  { h: "Ready for good works", r: "Titus 3:1-15", n: "Gentle citizenship flows from renewal by mercy.", kids: [] }
],
PHM: [
  { h: "Love and faith heard", r: "Philemon 1:1-7", n: "Paul thanks God for refreshing the saints.", kids: [] },
  { h: "Receive him as a brother", r: "Philemon 1:8-21", n: "Onesimus returns changed; debt charged to Paul.", kids: [] },
  { h: "A room prepared", r: "Philemon 1:22-25", n: "Guest room requested; grace of Christ Jesus closes.", kids: [] }
],
JAS: [
  { h: "Trials become maturity", r: "James 1:1-27", n: "Ask wisdom, hear and do the word.", kids: [ { h: "Tested faith", r: "James 1:2-18", n: "Trials produce steadfastness; every good gift is from above." }, { h: "Doers, not hearers only", r: "James 1:19-27", n: "Quick to listen, slow to speak; pure religion cares for widows." } ] },
  { h: "Faith without favouritism", r: "James 2:1-26", n: "Rich honoured, poor shamed is condemned.", kids: [ { h: "Love your neighbour at the gate", r: "James 2:1-13", n: "Partiality breaks the royal law; mercy triumphs over judgement." }, { h: "Faith works", r: "James 2:14-26", n: "Faith without works is dead, as Abraham's offering showed." } ] },
  { h: "Tame the tongue", r: "James 3:1-18", n: "Small rudder steers great ships; wisdom from above is gentle.", kids: [] },
  { h: "Submit, endure, pray", r: "James 4:1-5:20", n: "Conflicts, boasting, patience, and healing prayer.", kids: [ { h: "Draw near to God", r: "James 4:1-17", n: "Friendship with the world is enmity; humble yourselves." }, { h: "Patience and prayer", r: "James 5:1-20", n: "Rich warned; farmers wait; confess and pray for healing." } ] }
],
"1PE": [
  { h: "Living hope for exiles", r: "1 Peter 1:1-25", n: "Inheritance kept in heaven; tested faith proves gold.", kids: [ { h: "Chosen and protected", r: "1 Peter 1:1-9", n: "Born again to living hope; prophets foresaw Christ's sufferings." }, { h: "Be holy", r: "1 Peter 1:10-25", n: "Prepare minds for action; love one another from pure hearts." } ] },
  { h: "A holy people under pressure", r: "1 Peter 2:1-3:22", n: "Living stones honour authorities and suffer well.", kids: [ { h: "Living stones", r: "1 Peter 2:1-12", n: "A royal priesthood proclaims excellencies amid slander." }, { h: "Submit for the Lord's sake", r: "1 Peter 2:13-25", n: "Authorities, slaves, patience when wronged following Christ." }, { h: "Households and suffering", r: "1 Peter 3:1-22", n: "Wives, husbands, gentleness, Christ suffered for the unjust." } ] },
  { h: "Suffer as Christians", r: "1 Peter 4:1-19", n: "Arm yourselves with Christ's mind; fiery trials refine.", kids: [] },
  { h: "Shepherd and stand firm", r: "1 Peter 5:1-14", n: "Elders shepherd willingly; humble yourselves, resist the devil.", kids: [] }
],
"2PE": [
  { h: "Grow in every virtue", r: "2 Peter 1:1-21", n: "Faith supplemented by virtue; eyewitness and prophecy sure.", kids: [] },
  { h: "False teachers judged", r: "2 Peter 2:1-22", n: "Greedy deniers follow examples of angels, Noah, Lot.", kids: [] },
  { h: "The day delayed by patience", r: "2 Peter 3:1-18", n: "Scoffers answered; beloved be diligent and grow in grace.", kids: [] }
],
"1JN": [
  { h: "Fellowship in the light", r: "1 John 1:1-2:11", n: "Seen, heard, touched Word; walk in light, confess sin.", kids: [ { h: "Life made visible", r: "1 John 1:1-4", n: "What we have seen and touched we proclaim for joy complete." }, { h: "Advocate with the Father", r: "1 John 2:1-11", n: "Keep his commandments; whoever claims light must love brother." } ] },
  { h: "Abide, do not love the world", r: "1 John 2:12-29", n: "Little children are forgiven; antichrists have gone out.", kids: [] },
  { h: "Children of God love", r: "1 John 3:1-24", n: "Born of God cannot practise sin; love in deed and truth.", kids: [] },
  { h: "Test spirits, God is love", r: "1 John 4:1-21", n: "Confess Jesus come in flesh; perfect love casts out fear.", kids: [] },
  { h: "Born of God overcome", r: "1 John 5:1-21", n: "Faith overcomes the world; this is the eternal life.", kids: [] }
],
"2JN": [
  { h: "Grace, truth, and love", r: "2 John 1:1-6", n: "Walk in truth and love the commandment requires.", kids: [] },
  { h: "Do not welcome deceivers", r: "2 John 1:7-13", n: "Antichrists deny Jesus in flesh; greet them not.", kids: [] }
],
"3JN": [
  { h: "Gaius commended", r: "3 John 1:1-8", n: "Hospitality to travelling brothers is partnership in truth.", kids: [] },
  { h: "Diotrephes rebuked", r: "3 John 1:9-12", n: "Ambition that refuses brothers stands against Demetrius approved.", kids: [] },
  { h: "Face to face soon", r: "3 John 1:13-14", n: "More to say by mouth than pen; peace to you.", kids: [] }
],
JUD: [
  { h: "Intruders slipped in", r: "Jude 1:1-4", n: "The planned letter about salvation turns to urgent warning.", kids: [] },
  { h: "Examples of judgement", r: "Jude 1:5-16", n: "Unbelieving Israel, angels, Sodom; grumbling clouds without rain.", kids: [] },
  { h: "Build up, keep, rescue", r: "Jude 1:17-25", n: "Remember apostles, contend with mercy, God able to keep.", kids: [] }
]
};
function outlEsc(s) {
  if (NTApp.esc) return NTApp.esc(s);
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function outlRef(r) {
  return NTApp.refChip ? NTApp.refChip(r) : outlEsc(r);
}
function outlNodeHtml(node) {
  var html = "<li>", i;
  if (node.h) html += "<b>" + outlEsc(node.h) + "</b> ";
  if (node.r) html += outlRef(node.r) + " ";
  if (node.n) html += "- " + outlEsc(node.n);
  if (node.kids && node.kids.length) {
    html += "<ul>";
    for (i = 0; i < node.kids.length; i++) html += outlNodeHtml(node.kids[i]);
    html += "</ul>";
  }
  return html + "</li>";
}
/* Escaped nested outline HTML for a book, or "" when no outline is stored. */
NTApp.outlineHtml = function (bookId) {
  var nodes = NTApp.OUTLINES[bookId], html = "<ul class='outline'>", i;
  if (!nodes || !nodes.length) return "";
  for (i = 0; i < nodes.length; i++) html += outlNodeHtml(nodes[i]);
  var name = NTApp.bookById ? NTApp.bookById(bookId).name : bookId;
  return "<details class='card no-print'><summary><b>Argument outline - " + outlEsc(name) + "</b></summary>" + html + "</ul></details>";
};


