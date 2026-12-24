/* GyaanStack ATS resume checker. Runs fully in the browser. */
(function () {
  "use strict";
  var E = window.GSATS;
  var $ = function (id) { return document.getElementById(id); };
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var PDF = null; // facts from the last uploaded PDF

  function gc(ev) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: ev, title: ev, event: true }); } catch (e) {} }
  var A = window.GSATSCORE, DICT = A.DICT, S = A.S;
  // subject key -> GyaanStack interview set id (interview.php?set=); subjects without a close set open the full bank
  var IVSET = { gen: "llm", llm: "llm", rag: "rag", ag: "agents", ev: "evals", ml: "ml", dl: "llm", nlp: "nlp", ops: "infer", inf: "infer", py: "py", sd: "sysd", hld: "applied", sec: "safety", math: "ml", srch: "rag", gcp: "agents" };
  function check(t, j) { return A.check(t, j, PDF); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- PDF reading (column/table heuristics adapted from ats-screener's pdf parser) ---------- */
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  async function readPDF(file) {
    if (!window.pdfjsLib) { await loadScript(PDFJS + "pdf.min.js"); window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; }
    var pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, items = [], images = false;
    for (var p = 1; p <= pdf.numPages; p++) {
      var page = await pdf.getPage(p), tc = await page.getTextContent();
      try {
        var ops = await page.getOperatorList(), want = [pdfjsLib.OPS.paintImageXObject, pdfjsLib.OPS.paintJpegXObject, pdfjsLib.OPS.paintImageMaskXObject];
        for (var i = 0; i < ops.fnArray.length && !images; i++) if (want.indexOf(ops.fnArray[i]) >= 0) {
          var a = ops.argsArray[i]; if (a && a[1] > 50 && a[2] > 50) images = true; else if (a && typeof a[0] === "string") { try { var o = page.objs.get(a[0]); if (o && o.width > 50 && o.height > 50) images = true; } catch (e) { images = true; } }
        }
      } catch (e) {}
      var sp = false; tc.items.forEach(function (it) { if (it.str && it.str.trim()) { items.push({ t: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) || 10, p: p, sp: sp }); sp = false; } else if (it.str) sp = true; });
    }
    items.sort(function (a, b) { return a.p - b.p || (Math.abs(a.y - b.y) > 3 ? b.y - a.y : a.x - b.x); });
    var lines = [], cur = [];
    function flush() { if (!cur.length) return; cur.sort(function (a, b) { return a.x - b.x; }); var s = cur[0].t; for (var j = 1; j < cur.length; j++) { var g = cur[j].x - (cur[j - 1].x + cur[j - 1].w); s += (g > cur[j].h * 3 ? "    " : (g > cur[j].h * 0.2 || cur[j].sp) && !/ $/.test(s) ? " " : "") + cur[j].t; } lines.push(unspace(s.replace(/\s+$/, ""))); cur = []; }
    // letter-spaced headings ("S U M M A R Y") come out of PDFs as single letters: join them back into words
    function unspace(l) { var t = l.trim().split(/\s+/); if (t.length < 4 || !/^[A-Z&\s]+$/.test(l.trim()) || t.filter(function (x) { return x.length === 1; }).length / t.length < 0.6) return l; return t.join("").replace(/^(WORK|PROFESSIONAL|TECHNICAL|KEY|CORE|ACADEMIC|PERSONAL)(?=[A-Z]{4})/, "$1 ").replace(/(?=(EXPERIENCE|SKILLS|PROJECTS|SUMMARY|HIGHLIGHTS|ACHIEVEMENTS|CERTIFICATIONS)$)(?!^)/, " ").replace(/^([A-Z]+)  /, "$1 ").trim(); }
    items.forEach(function (it) { var prev = cur[cur.length - 1]; if (prev && (prev.p !== it.p || Math.abs(prev.y - it.y) > 3)) { if (prev.p === it.p && prev.y - it.y > prev.h * 1.9) { flush(); lines.push(""); } else flush(); } cur.push(it); });
    flush();
    // columns: distinct x clusters far apart, each holding a real share of the text
    var cols = false, tables = false;
    if (items.length >= 20) {
      var xc = {}; items.forEach(function (it) { var x = Math.round(it.x / 10) * 10; xc[x] = (xc[x] || 0) + 1; });
      var big = Object.keys(xc).map(Number).filter(function (x) { return xc[x] > items.length * 0.08; }).sort(function (a, b) { return a - b; });
      for (var k = 1; k < big.length; k++) if (big[k] - big[k - 1] > 150) cols = true;
    }
    if (items.length >= 10) {
      var rows = {}; items.forEach(function (it) { var y = it.p * 10000 + Math.round(it.y / 3) * 3; (rows[y] = rows[y] || []).push(it); });
      var tr = 0; Object.keys(rows).forEach(function (y) { var r = rows[y].sort(function (a, b) { return a.x - b.x; }); if (r.length >= 3) { var big2 = 0; for (var m = 1; m < r.length; m++) if (r[m].x - (r[m - 1].x + r[m - 1].w) > 30) big2++; if (big2 >= 2) tr++; } });
      tables = tr >= 3;
    }
    var text = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
    return { text: text, pages: pdf.numPages, cols: cols, tables: tables, images: images, chars: text.replace(/\s/g, "").length };
  }

  /* ---------- render ---------- */
  function tier(s) { return s >= 75 ? "" : s >= 50 ? "mid" : "low"; }
  function render(res) {
    $("out").hidden = false;
    var s = res.total; $("score").textContent = s;
    var ring = $("ring"); ring.className = "ring " + tier(s); ring.setAttribute("aria-label", "Match score " + s + " out of 100");
    requestAnimationFrame(function () { $("ringV").style.strokeDashoffset = 326.7 * (1 - s / 100); });
    $("verdict").textContent = (s >= 80 ? "Strong match. Fix the few gaps below and apply." : s >= 65 ? "Good base. A few changes will lift it well above most applicants." : s >= 45 ? "Partial match. Work through the fixes below before you apply." : "Low match. This resume needs real changes for this job.")
      + (res.hasJD ? "" : " Add a job description to see keyword match.");
    $("bd").innerHTML = res.parts.map(function (p) {
      return '<li><span class="nm">' + p.n + '<small>' + p.d + ' · weight ' + p.w + '%</small></span><span class="bar" aria-hidden="true"><i class="' + tier(p.s) + '" style="width:' + p.s + '%"></i></span><span class="v">' + p.s + '</span>' + (p.why ? '<span class="why">' + esc(p.why) + '</span>' : "") + '</li>';
    }).join("");
    var pl = res.plat || [];
    $("platCard").hidden = !pl.length;
    $("plat").innerHTML = pl.map(function (x) { return '<li><span class="nm">' + esc(x.system) + '</span><span class="bar" aria-hidden="true"><i class="' + tier(x.overallScore) + '" style="width:' + x.overallScore + '%"></i></span><span class="v">' + x.overallScore + '</span><span class="pf ' + (x.passesFilter ? "y" : "n") + '">' + (x.passesFilter ? "Likely passes" : "May be filtered") + '</span></li>'; }).join("");
    function chips(list, cls) { return list.length ? list.map(function (k) { return '<span' + (cls && k.req && !k.other ? ' class="rq" title="Required skill"' : "") + '>' + esc(k.label) + (cls && k.req && !k.other ? '<em>required</em>' : "") + '</span>'; }).join("") : '<span class="none">' + (res.hasJD ? "None" : "Paste a job description to compare keywords.") + '</span>'; }
    $("miss").innerHTML = chips(res.missing, true); $("found").innerHTML = chips(res.matched, false);
    $("missN").textContent = res.hasJD ? "(" + res.missing.length + ")" : ""; $("foundN").textContent = res.hasJD ? "(" + res.matched.length + ")" : "";
    $("warn").innerHTML = res.warn.map(function (w) { return /^OK:/.test(w) ? '<li class="ok">' + esc(w.slice(3)) + '</li>' : '<li>' + esc(w) + '</li>'; }).join("");
    $("fixes").innerHTML = res.fixes.map(function (f) { return "<li>" + f + "</li>"; }).join("");
    // next step: missing keywords -> GyaanStack subjects (gap), or interview practice for found ones (ready, score 80+)
    var bySub = {}, IV = "https://gyaanstack.com/_auth/interview.php", LIB = "https://gyaanstack.com/";
    res.missing.forEach(function (k) { var sk = k.dict != null ? DICT[k.dict][2] : null; if (!sk || !S[sk]) return; (bySub[sk] = bySub[sk] || []).push(k.label); });
    var keys = Object.keys(bySub).sort(function (a, b) { return bySub[b].length - bySub[a].length; }).slice(0, 4);
    function ivUrl(sk) { var set = IVSET[sk]; return IV + (set ? "?set=" + set : ""); }
    function ext(h, ev, cls, txt) { return '<a class="btn btn-line btn-sm" href="' + h + '" target="_blank" rel="noopener" data-ev="' + ev + '">' + txt + '</a>'; }
    var gap = res.hasJD && s < 80 && keys.length > 0;
    $("nextGap").hidden = !gap; $("nextReady").hidden = gap;
    if (gap) {
      $("learnList").innerHTML = keys.map(function (sk) { var sub = S[sk];
        return '<div class="lr"><span class="kw">' + esc(bySub[sk].slice(0, 3).join(", ")) + '</span><span class="sub"><b>' + esc(sub[1]) + '</b><span>Topics in learning order, topic checks, interview practice</span></span><span class="go">' +
          ext(LIB + sub[0] + "/", "ats-next-subject", "", "Open subject") + ext(ivUrl(sk), "ats-next-practice", "", "Practice questions") + '</span></div>'; }).join("");
      gc("ats-next-shown-gap");
    } else {
      var top = [], seen = {};
      res.matched.forEach(function (k) { var sk = k.dict != null ? DICT[k.dict][2] : null; if (!sk || !S[sk] || seen[sk] || top.length >= 3) return; seen[sk] = 1; top.push([k.label, sk]); });
      $("readyLead").textContent = top.length ? "The job asks for " + top.map(function (t) { return t[0]; }).join(", ").replace(/, ([^,]*)$/, " and $1") + ". These are the questions interviewers ask about them, with model answers and a timed mock round."
        : "Practise the questions interviewers ask for GenAI and ML roles, with model answers and a timed mock round.";
      $("readyList").innerHTML = top.map(function (t) { return '<div class="lr"><span class="kw">' + esc(t[0]) + '</span><span class="sub"><b>' + esc(S[t[1]][1]) + ' interview questions</b><span>Short model answers, spaced review</span></span><span class="go">' + ext(ivUrl(t[1]), "ats-ready-practice", "", "Practise") + '</span></div>'; }).join("");
      gc("ats-next-shown-ready");
    }
    document.querySelectorAll("#learn [data-ev]").forEach(function (a) { a.onclick = function () { gc(a.dataset.ev); }; });
    $("ctaLearnTop").onclick = function () { gc("ats-learn"); };
    // hand-off to the builder
    try { var fb = FROMB && $("resume").value === FROMB.resume ? FROMB.rid : null; sessionStorage.setItem("gsa_ats_hint", JSON.stringify({ missing: res.missing.slice(0, 20).map(function (k) { return k.label; }), jd: $("jd").value.slice(0, 20000), score: s, rid: fb, resume: fb ? "" : $("resume").value.slice(0, 40000), t: Date.now() })); $("ctaFix").href = fb ? "/resume-builder/#build" : "/resume-builder/"; } catch (e) {}
    $("out").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }

  /* ---------- events ---------- */
  function setMeta() { var t = $("resume").value.trim(); $("resumeMeta").textContent = t ? t.split(/\s+/).length + " words" + (PDF && PDF.text === $("resume").value ? " read from your PDF (" + PDF.pages + " page" + (PDF.pages > 1 ? "s" : "") + "). You can edit the text." : "") : ""; }
  async function onFile(f) {
    if (!f) return; $("err").textContent = ""; $("fileName").textContent = f.name;
    try {
      if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
        $("resumeMeta").textContent = "Reading your PDF in the browser…";
        PDF = await readPDF(f);
        if (PDF.chars < 80) { $("resume").value = ""; PDF.scanned = true; scannedResult(); return; }
        $("resume").value = PDF.text;
      } else { PDF = null; $("resume").value = await f.text(); }
      setMeta();
    } catch (e) { PDF = null; $("resumeMeta").textContent = ""; $("err").textContent = "Could not read that file. Try another PDF, or paste the text instead."; }
  }
  function scannedResult() {
    $("resumeMeta").textContent = "";
    render({ total: 0, hasJD: $("jd").value.trim().length > 40, matched: [], missing: [], parts: [{ n: "Readable text", d: "Text an ATS can extract", s: 0, w: 100, why: "No selectable text found in " + PDF.pages + " page" + (PDF.pages > 1 ? "s" : "") }],
      warn: ["This PDF has no readable text. It is a scan or an image export, so an ATS sees an empty resume."],
      fixes: ["<b>Export the resume again as a text PDF</b> from Word or Google Docs (File → Download → PDF), not a scan or a photo.", "<b>Or rebuild it in the free resume builder</b>, which makes ATS-readable PDFs.", "<b>Then check again here</b>, or paste the text into the box to check the content now."] });
    gc("ats-check-run");
  }
  $("file").addEventListener("change", function () { onFile(this.files[0]); });
  var drop = $("drop");
  ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("on"); }); });
  ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("on"); }); });
  drop.addEventListener("drop", function (e) { var f = e.dataTransfer && e.dataTransfer.files[0]; if (f) onFile(f); });
  $("resume").addEventListener("input", setMeta);
  $("atsForm").addEventListener("submit", function (e) {
    e.preventDefault(); $("err").textContent = "";
    var txt = $("resume").value;
    if (txt.trim().split(/\s+/).length < 30) { if (PDF && PDF.scanned) { scannedResult(); return; } $("err").textContent = "Add your resume first: upload a PDF or paste at least a few lines of text."; $("resume").focus(); return; }
    try { render(check(txt, $("jd").value)); gc("ats-check-run"); } catch (err) { console.error(err); $("err").textContent = "Something went wrong while checking. Please paste the text and try again."; }
  });
  $("clear").addEventListener("click", function () { $("resume").value = ""; $("jd").value = ""; $("file").value = ""; PDF = null; $("fileName").textContent = "or drop it here · PDF or .txt"; $("out").hidden = true; setMeta(); $("err").textContent = ""; });
  $("ctaFix").addEventListener("click", function () { gc("ats-fix-builder"); });
  $("sample").addEventListener("click", function () { PDF = null; $("resume").value = SAMPLE_R; $("jd").value = SAMPLE_J; setMeta(); $("run").focus(); });

  /* ---------- hand-off from the resume builder: prefill and run ---------- */
  var FROMB = null;
  try { FROMB = JSON.parse(sessionStorage.getItem("gsa_ats_prefill") || "null"); sessionStorage.removeItem("gsa_ats_prefill"); } catch (e) { FROMB = null; }
  if (FROMB && FROMB.resume && Date.now() - (FROMB.t || 0) < 1800e3) {
    $("resume").value = FROMB.resume; $("jd").value = FROMB.jd || ""; setMeta(); gc("ats-from-builder");
    setTimeout(function () { $("run").click(); }, 0);
  } else FROMB = null;

  var SAMPLE_R = "Priya Sharma\nSenior Software Engineer · Bengaluru\npriya.sharma@example.com · +91 98450 12345 · linkedin.com/in/priyasharma-example\n\nSUMMARY\nBackend engineer with 6 years in Python and Java. For the last 2 years I have built LLM features for a customer-support product used by 300 support agents, from retrieval to evaluation and rollout.\n\nEXPERIENCE\nSenior Software Engineer, Acme Support Cloud\nMar 2022 – Present\n• Built a retrieval-augmented generation assistant over 12,000 help articles using LangChain and pgvector, cutting average handle time by 18%\n• Responsible for prompt templates and the evaluation dashboard used in weekly quality reviews\n• Led the migration of 14 microservices to Kubernetes on AWS, saving ₹40 lakh a year in hosting\n• Worked on FastAPI services for the agent console and its streaming chat endpoint\n• Added PII redaction before every model call after a security review, with zero findings in the next audit\n• Mentored 3 junior engineers through their first production releases\n\nSoftware Engineer, Brightline Payments\nJul 2019 – Feb 2022\n• Developed REST APIs in Java Spring Boot handling 2M requests a day at 99.95% uptime\n• Automated nightly reconciliation with Airflow, removing 6 hours of manual work a week\n• Cut p95 latency of the refunds service from 900 ms to 250 ms by adding Redis caching\n• Wrote integration tests that raised coverage from 40% to 78%\n\nPROJECTS\nSupport ticket triage bot (github.com/priya-example/triage-bot)\n• Classifies incoming tickets with an open-source LLM and routes 70% of them without a human\n\nSKILLS\nPython, Java, FastAPI, Spring Boot, LangChain, LLMs, pgvector, PostgreSQL, Redis, Docker, Kubernetes, AWS, Airflow, Git\n\nEDUCATION\nB.Tech, Computer Science, VIT Vellore, 2019";
  var SAMPLE_J = "Senior GenAI Engineer (Bengaluru, hybrid)\n\nWhat you'll do\nDesign and ship RAG and agentic workflows for enterprise customers. Own evaluation, guardrails and observability for LLM features in production.\n\nRequirements\n- 5+ years of software engineering with Python\n- Hands-on with LLMs, RAG, embeddings and vector databases (pgvector, Pinecone or Weaviate)\n- Experience with LangGraph or similar agent frameworks, and MCP / tool calling\n- LLM evaluation (Ragas, LLM-as-a-judge) and prompt engineering\n- Docker, Kubernetes and AWS (Bedrock a plus)\n\nNice to have\n- Fine-tuning with LoRA\n- vLLM or other model serving\n- Azure OpenAI";

  // shared theme button
  var root = document.documentElement, tb = document.querySelector(".theme-btn");
  if (tb) tb.addEventListener("click", function () { var cur = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"), next = cur === "dark" ? "light" : "dark"; root.dataset.theme = next; try { localStorage.setItem("gsa-theme", next); } catch (e) {} });
})();
