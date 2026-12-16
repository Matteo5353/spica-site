
// Set this to show an email address in the contact line. Left empty, the page asks people to contact whoever shared it.
var CONTACT_EMAIL = "";
var CONTACT_PHONE = "";
var FORM_ENDPOINT = "https://formsubmit.co/ajax/matteovio04@gmail.com";

var NAMES = ["None","Watch","Warning","Severe"];
var WEIGHT = [0, 0.25, 0.6, 1];
var NOW = 5; // index of the current week in the 12-week strip
var regions = [
  {name:"Sul de Minas", cc:"Brazil", sup:"Supplier A", share:35},
  {name:"Cerrado Mineiro", cc:"Brazil", sup:"Supplier B", share:25},
  {name:"Huila", cc:"Colombia", sup:"Supplier C", share:25},
  {name:"Eje Cafetero", cc:"Colombia", sup:"Supplier D", share:15}
];
var Z = [0,0,0,0,0,0,0,0,0,0,0,0];
var SCEN = [
  {key:"frost", label:"Cold snap in Brazil", hz:["frost","frost","heat","heat"],
   w:[[0,0,0,1,2,3,3,2,1,0,0,0],[0,0,0,0,1,1,1,0,0,0,0,0],[0,1,1,0,0,0,0,0,0,0,0,0],Z]},
  {key:"drought", label:"Dry spell in Brazil", hz:["drought","drought","heat","heat"],
   w:[[0,0,0,1,1,1,1,2,2,2,1,1],[0,0,1,1,1,2,2,2,3,3,2,2],[0,0,0,0,0,0,0,0,0,0,0,0],Z]},
  {key:"heat", label:"Heat in Colombia", hz:["frost","frost","heat","heat"],
   w:[Z,Z,[0,1,1,1,2,2,2,2,1,1,1,0],[0,0,1,1,1,1,2,1,1,0,0,0]]},
  {key:"calm", label:"A quiet fortnight", hz:["frost","drought","heat","heat"],
   w:[Z,[0,0,0,0,0,1,1,0,0,0,0,0],[0,0,0,1,0,0,0,0,0,0,0,0],Z]}
];
var WHY = {
  frost:["No frost rule triggered.","Forecast minimum among the coldest 4% of winter nights for this region. Example rule.","Forecast minimum among the coldest 1.5% of winter nights for this region. Example rule.","Forecast minimum among the coldest 0.5% of winter nights for this region. Example rule."],
  drought:["No drought rule triggered.","30-day rain in the lowest 15% of comparable periods. Example rule.","30-day rain in the lowest 10% of comparable periods. Example rule.","30-day rain in the lowest 5% of comparable periods. Example rule."],
  heat:["No heat rule triggered.","Daily maximum of 34 °C or more on 2 days. Example rule.","Daily maximum of 34 °C or more on 3 days. Example rule.","Daily maximum of 34 °C or more on 5 days. Example rule."]
};
var ASK = {
  frost:"how much of the current crop is still on the tree, and whether pickup or shipping dates could move",
  drought:"how dry the last month has been on their farms and whether they expect lower volumes or delays",
  heat:"whether the heat is affecting flowering or drying, and whether delivery timing is still firm"
};
var cur = 0;

function lvl(i){ return SCEN[cur].w[i][NOW]; }

function build(){
  if(!document.getElementById("rowsBox")) return;
  var sc = document.getElementById("scen");
  sc.innerHTML = "";
  SCEN.forEach(function(s, k){
    var b = document.createElement("button");
    b.type = "button"; b.textContent = s.label; b.setAttribute("aria-pressed", k===cur ? "true":"false");
    b.addEventListener("click", function(){ cur = k; build(); update(); });
    sc.appendChild(b);
  });
  var box = document.getElementById("rowsBox");
  box.innerHTML = "";
  regions.forEach(function(r, i){
    var w = SCEN[cur].w[i], hz = SCEN[cur].hz[i], L = w[NOW];
    var cells = w.map(function(v, t){
      return '<i class="lv'+v+(t>NOW?' fut':'')+(t===NOW?' now':'')+'" title="Week '+(t-NOW>0?'+':'')+(t-NOW)+': '+NAMES[v]+'"></i>';
    }).join("");
    var row = document.createElement("div");
    row.className = "drow";
    row.innerHTML =
      '<div class="dr-head"><span><span class="rname">'+r.name+'</span> <span class="rsup">· '+r.cc+' · '+r.sup+'</span></span><span class="pill p'+L+'">'+NAMES[L]+' · '+hz+'</span></div>'+
      '<div class="strip" role="img" aria-label="'+r.name+': 12-week conditions, now '+NAMES[L]+'">'+cells+'</div>'+
      '<div class="axis"><span>6 weeks back</span><span>now</span><span>6 weeks ahead</span></div>'+
      '<p class="why">'+WHY[hz][L]+'</p>'+
      '<div class="share mini"><label for="sh'+i+'">Share of volume</label><input type="range" min="0" max="100" step="5" id="sh'+i+'" value="'+r.share+'"><output id="so'+i+'" for="sh'+i+'">'+r.share+'%</output></div>';
    box.appendChild(row);
    row.querySelector("input[type=range]").addEventListener("input", function(e){
      r.share = +e.target.value; document.getElementById("so"+i).textContent = r.share + "%"; update();
    });
  });
}

function update(){
  var HAS_HERO = !!document.getElementById("hcRows");
  var HAS_DASH = !!document.getElementById("rowsBox");
  if(!HAS_HERO && !HAS_DASH) return;
  var total = regions.reduce(function(a, r){ return a + r.share; }, 0);
  var score = 0, risk = 0;
  regions.forEach(function(r, i){
    var f = total ? r.share/total : 0, L = lvl(i);
    score += f * WEIGHT[L];
    if (L >= 2) risk += f;
  });
  var rp = Math.round(risk*100);
  if(HAS_DASH){document.getElementById("scoreOut").textContent = score.toFixed(2);
  document.getElementById("riskOut").textContent = rp + "%";}
  function paintBar(id){
    var bar = document.getElementById(id); bar.innerHTML = "";
    regions.forEach(function(r, i){
      var f = total ? r.share/total*100 : 0, L = lvl(i);
      var s = document.createElement("span");
      s.className = "lv"+L; s.style.width = f+"%"; s.title = r.name+": "+NAMES[L];
      s.style.borderRight = "2px solid var(--panel)";
      bar.appendChild(s);
    });
  }
  if(HAS_DASH) paintBar("bar"); if(HAS_HERO) paintBar("hcBar");
  if(HAS_HERO){
  // hero card
  document.getElementById("hcScen").textContent = SCEN[cur].label;
  document.getElementById("hcScore").textContent = score.toFixed(2);
  document.getElementById("hcRisk").textContent = rp + "%";
  document.getElementById("hcRows").innerHTML = regions.map(function(r, i){
    var L = lvl(i);
    return '<div class="hc-row"><span>'+r.name+'</span><span class="pill p'+L+'">'+NAMES[L]+'</span></div>';
  }).join("");
  }
  if(!HAS_DASH) return;
  // questions for suppliers
  var asks = [];
  regions.forEach(function(r, i){
    var L = lvl(i);
    if (L >= 2 && r.share > 0) asks.push("Ask "+r.sup+" ("+r.name+"): "+ASK[SCEN[cur].hz[i]]+".");
  });
  var ul = document.getElementById("askOut");
  ul.innerHTML = asks.length ? asks.map(function(t){ return "<li>"+t+"</li>"; }).join("") : "<li>Nothing at warning or above. Keep watching the amber regions.</li>";
  // brief
  var lines = ["Supply risk brief: Example buyer (illustrative)",
    "Scenario: " + SCEN[cur].label,
    "Exposure score: " + score.toFixed(2) + " (0 to 1). Volume at warning or above: " + rp + "%.", ""];
  regions.forEach(function(r, i){
    var f = total ? Math.round(r.share/total*100) : 0, L = lvl(i);
    lines.push(r.name + " (" + r.cc + "): " + NAMES[L].toLowerCase() + ", " + f + "% of volume. " + WHY[SCEN[cur].hz[i]][L]);
  });
  lines.push("", "Monitoring only. Not a forecast of yield or price.");
  document.getElementById("briefOut").textContent = lines.join("\n");
}

if(document.getElementById("copyBtn")) document.getElementById("copyBtn").addEventListener("click", function(){
  var msg = document.getElementById("copyMsg");
  var text = document.getElementById("briefOut").textContent;
  try {
    navigator.clipboard.writeText(text).then(function(){ msg.textContent = "Copied."; }, function(){ msg.textContent = "Select the text to copy it."; });
  } catch(e) { msg.textContent = "Select the text to copy it."; }
});

(function(){
  var el = document.getElementById("contactLine"); if(!el) return;
  el.textContent = CONTACT_EMAIL ? "To ask for early access, write to " + CONTACT_EMAIL + "." : CONTACT_PHONE ? "To take part or ask for early access, send Matteo a message (WhatsApp or text) on " + CONTACT_PHONE + "." : "To take part or ask for early access, fill in the request form above.";
})();

build(); update();
