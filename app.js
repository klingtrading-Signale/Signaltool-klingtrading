// A++ Signal Webtool v2 (no journal) + Auto-Trade (Vercel API)
(function(){
  const LS_KEY = "ajs_last_signal_v2";
  const $ = (s,r=document)=>r.querySelector(s);

  // Tick & Risiko Utilities
  const AJS_TICKS = {
    ES:  { size: 0.25, value: 12.5 },
    MES: { size: 0.25, value: 1.25 },
    NQ:  { size: 0.25, value: 5 },
    MNQ: { size: 0.25, value: 0.5 }
  };
  const AJS_CRYPTO = new Set(["BTC","ETH","SOL","XRP","DOGE","SHIB","ADA","BNB"]);
  const AJS_MICRO_OF = { ES: "MES", NQ: "MNQ" };

  function getTickSpec(market) {
    const m = String(market||"").toUpperCase().trim();
    if (AJS_TICKS[m]) return AJS_TICKS[m];
    if (AJS_CRYPTO.has(m)) return { size: 0.01, value: 1 };
    return { size: 0.01, value: 1 };
  }
  function parseNum(v){ const x=Number(String(v).replace(",", ".")); return Number.isFinite(x)?x:NaN; }
  function calcRiskUSD(entry, sl, market, contracts=1){
    const { size, value } = getTickSpec(market);
    const dist = Math.abs(parseNum(entry) - parseNum(sl));
    if (!Number.isFinite(dist) || dist <= 0) return NaN;
    const ticks = Math.ceil(dist / size);
    return ticks * value * (contracts||1);
  }
  function getMaxRiskUSD(){
    const el = $("#maxRiskUSD");
    if (!el) return NaN;
    const v = parseNum(el.value);
    return Number.isFinite(v) && v > 0 ? v : NaN;
  }
  function proposeMicroAlternative(market, entry, sl, maxRiskUSD) {
    const micro = AJS_MICRO_OF[String(market||"").toUpperCase()];
    if (!micro) return null;
    const risk1 = calcRiskUSD(entry, sl, micro, 1);
    if (!Number.isFinite(risk1) || risk1 <= 0) return null;
    const maxLots = Math.floor(maxRiskUSD / risk1);
    if (maxLots < 1) return null;
    return {
      market: micro,
      contracts: maxLots,
      riskPerContractUSD: risk1,
      riskTotalUSD: risk1 * maxLots
    };
  }

  $("#date").value = new Date().toISOString().slice(0,10);
  try{
    const cached = JSON.parse(localStorage.getItem(LS_KEY)||"");
    if (cached && cached.market){ window.LAST_SIGNAL = cached; show(cached); }
  }catch(_){}

  function buildSignal(){
    const date = ($("#date")?.value) || new Date().toISOString().slice(0,10);
    let market = $("#market")?.value?.trim();
    const side = $("#side")?.value;
    const orderType = $("#orderType")?.value;
    const entry = parseNum($("#entry")?.value);
    const sl    = parseNum($("#sl")?.value);
    const tp1   = parseNum($("#tp1")?.value);
    const tp2   = parseNum($("#tp2")?.value);
    const tp3   = parseNum($("#tp3")?.value);
    const crv   = parseNum($("#crv")?.value);
    const tp1Prob = parseNum($("#tp1Prob")?.value);
    let contracts = parseInt($("#contracts")?.value || "1",10) || 1;
    const note = ($("#note")?.value || "").trim();
    const autoMicro = $("#autoMicroToggle")?.checked === true;

    if (!market) throw new Error("Bitte Market wählen.");
    if (!side) throw new Error("Bitte Side wählen.");
    if (orderType === "Limit" && !Number.isFinite(entry)) throw new Error("Bei Limit bitte Entry angeben.");
    if (!Number.isFinite(sl)) throw new Error("Bitte gültigen Stop (SL) angeben.");

    const tps = [];
    if (Number.isFinite(tp1)) tps.push(tp1);
    if (Number.isFinite(tp2)) tps.push(tp2);
    if (Number.isFinite(tp3)) tps.push(tp3);

    const maxRisk = getMaxRiskUSD();
    const riskPer1 = calcRiskUSD(entry, sl, market, 1);
    if (!Number.isFinite(riskPer1) || riskPer1 <= 0) {
      throw new Error("Konnte Risiko nicht berechnen (Entry/SL prüfen).");
    }

    let blockedByRisk = false;
    let recommendation = null;
    let autoSwitched = false;

    if (Number.isFinite(maxRisk)) {
      const maxLotsSelected = Math.floor(maxRisk / riskPer1);
      if (maxLotsSelected < 1) {
        recommendation = proposeMicroAlternative(market, entry, sl, maxRisk);
        if (recommendation) {
          if (autoMicro) {
            market = recommendation.market;
            contracts = recommendation.contracts;
            const mEl = $("#market"); if (mEl) mEl.value = market;
            const cEl = $("#contracts"); if (cEl) cEl.value = String(contracts);
            autoSwitched = true;
          } else {
            blockedByRisk = true;
          }
        } else {
          throw new Error(`Max-Risiko ${maxRisk.toFixed(2)}$ überschritten: 1 ${market.toUpperCase()} ≈ ${riskPer1.toFixed(2)}$. SL enger setzen oder Micro wählen.`);
        }
      } else {
        if (contracts > maxLotsSelected) {
          contracts = maxLotsSelected;
          const cEl = $("#contracts"); if (cEl) cEl.value = String(contracts);
        }
      }
    }

    const riskTotal = calcRiskUSD(entry, sl, market, contracts);

    return {
      date, market, side, orderType,
      entry, sl, tps,
      crv, tp1Prob,
      contracts,
      riskPerContractUSD: calcRiskUSD(entry, sl, market, 1),
      riskTotalUSD: riskTotal,
      note,
      blockedByRisk,
      recommendation,
      autoSwitched
    };
  }

  function show(sig){
    const rows = [
      `Datum: ${sig.date}`,
      `Markt: ${sig.market}`,
      `Side: ${sig.side}`,
      `Order: ${sig.orderType}`,
      `Entry: ${Number.isFinite(sig.entry)?sig.entry:"-"}`,
      `SL: ${Number.isFinite(sig.sl)?sig.sl:"-"}`,
      `TPs: ${sig.tps?.length ? sig.tps.join(", ") : "-"}`,
      `CRV: ${Number.isFinite(sig.crv)?sig.crv:"-"}`,
      `TP1-Prob: ${Number.isFinite(sig.tp1Prob)?sig.tp1Prob:"-"}`,
      `Contracts: ${sig.contracts}`,
      `Risiko/Kontrakt (USD): ${Number.isFinite(sig.riskPerContractUSD)?sig.riskPerContractUSD.toFixed(2):"-"}`,
      `Gesamt-Risiko (USD): ${Number.isFinite(sig.riskTotalUSD)?sig.riskTotalUSD.toFixed(2):"-"}`
    ];
    if (sig.autoSwitched && sig.recommendation){
      rows.push(`↪️ Auto auf ${sig.recommendation.market} gewechselt (max. Contracts gemäß Max-Risiko).`);
    } else if (sig.blockedByRisk && sig.recommendation){
      const r = sig.recommendation;
      rows.push(
        "⚠️ Mini überschreitet Max-Risiko.",
        `Empfehlung: ${r.market} mit ${r.contracts} Kontrakt(en)`,
        `→ Risiko/Kontrakt: ${r.riskPerContractUSD.toFixed(2)} USD, Gesamt: ${r.riskTotalUSD.toFixed(2)} USD`
      );
    }
    if (sig.note) rows.push(`Note: ${sig.note}`);
    $("#preview").textContent = rows.join("\n");
  }

  $("#btnBuild").addEventListener("click", ()=>{
    try{
      const sig = buildSignal();
      window.LAST_SIGNAL = sig;
      localStorage.setItem(LS_KEY, JSON.stringify(sig));
      $("#msg").textContent = "Signal erstellt und gespeichert (LAST_SIGNAL)";
      show(sig);
    }catch(e){
      $("#msg").textContent = "Fehler: " + e.message;
    }
  });

  $("#btnCopy").addEventListener("click", async ()=>{
    try{
      const sig = window.LAST_SIGNAL || JSON.parse(localStorage.getItem(LS_KEY)||"{}");
    if (!sig || !sig.market) throw new Error("Kein LAST_SIGNAL vorhanden.");
      const txt = $("#preview").textContent.trim();
      await navigator.clipboard.writeText(txt);
      $("#msg").textContent = "Signal-Text in Zwischenablage.";
    }catch(e){
      $("#msg").textContent = "Kopieren fehlgeschlagen: " + e.message;
    }
  });

  $("#btnAutoTrade").addEventListener("click", async ()=>{
    try{
      const base = ($("#apiBase").value||"/api").replace(/\/$/,"");
      const sig = window.LAST_SIGNAL || JSON.parse(localStorage.getItem(LS_KEY)||"{}");
      if (!sig || !sig.market) throw new Error("Kein LAST_SIGNAL vorhanden. Erst „Signal erstellen“ klicken.");
      const isCrypto = /^(BTC|ETH|SOL|XRP|DOGE|SHIB|ADA|BNB)$/i.test(sig.market);
      if (!isCrypto){ throw new Error("Auto-Trade Demo unterstützt nur Crypto (USD‑M Perp)."); }
      if (!sig.contracts){
        const c = prompt("Contracts:", "1");
        if (!c) return;
        sig.contracts = Number(c);
      }
      const r = await fetch(base + "/trade", {
        method:"POST",
        headers:{ "content-type":"application/json" },
        body: JSON.stringify(sig)
      });
      const j = await r.json();
      $("#msg").textContent = "Order gesendet. Status " + r.status + ". Antwort siehe unten.";
      $("#pingOut").textContent = JSON.stringify(j, null, 2);
    }catch(e){
      $("#msg").textContent = "Fehler: " + e.message;
    }
  });

  $("#btnPing").addEventListener("click", async ()=>{
    try{
      const base = ($("#apiBase").value||"/api").replace(/\/$/,"");
      const r = await fetch(base + "/ping");
      const j = await r.json();
      $("#pingOut").textContent = JSON.stringify(j, null, 2);
      $("#msg").textContent = "Ping ok.";
    }catch(e){
      $("#msg").textContent = "Ping fehlgeschlagen: " + e.message;
    }
  });
})();