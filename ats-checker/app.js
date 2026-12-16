/* GyaanStack ATS resume checker. Runs fully in the browser. */
(function () {
  "use strict";
  var E = window.GSATS;
  var $ = function (id) { return document.getElementById(id); };
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var PDF = null; // facts from the last uploaded PDF

  function gc(ev) { try { if (window.goatcounter && goatcounter.count) goatcounter.count({ path: ev, title: ev, event: true }); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- keyword dictionary: canonical, label, variants, subject ---------- */
  var S = {
    gen: ["generative-ai", "Generative AI & Prompting", 1], llm: ["llm-foundations", "LLM Foundations & Training"],
    rag: ["rag", "RAG & Retrieval"], ag: ["agents", "Agents & Agentic AI"], ev: ["evals-llmops", "Evals & LLMOps"],
    ml: ["machine-learning", "Machine Learning & Data Science"], dl: ["deep-learning", "Deep Learning", 1], nlp: ["nlp", "NLP"],
    cv: ["cv", "Computer Vision"], ops: ["mlops", "MLOps & Deployment"], inf: ["inference-engineering", "LLM Inference Engineering"],
    py: ["python-engineering", "Python & Engineering"], sd: ["genai-system-design", "GenAI System Design"], hld: ["system-design", "System Design & HLD"],
    sec: ["security", "AI & Application Security"], rl: ["reinforcement-learning", "Reinforcement Learning"], math: ["math-for-ml", "Mathematics for ML"],
    srch: ["search-relevance", "Search & Relevance Engineering"], gcp: ["gcp-agentic", "Google Cloud Agentic AI"]
  };
  var DICT = [
    ["LLM", ["llm", "llms", "large language model", "large language models"], "llm"],
    ["Generative AI", ["generative ai", "genai", "gen ai", "gen-ai"], "gen"],
    ["RAG", ["rag", "retrieval-augmented generation", "retrieval augmented generation", "retrieval-augmented", "graphrag"], "rag"],
    ["Prompt engineering", ["prompt engineering", "prompting", "prompt design", "prompt engineer"], "gen"],
    ["AI agents", ["ai agents", "ai agent", "agentic", "agentic ai", "multi-agent", "multi agent", "autonomous agents"], "ag"],
    ["MCP", ["mcp", "model context protocol"], "ag"],
    ["Tool calling", ["tool calling", "function calling", "tool use"], "ag"],
    ["LangChain", ["langchain"], "rag"], ["LangGraph", ["langgraph"], "ag"], ["LlamaIndex", ["llamaindex", "llama index", "llama-index"], "rag"],
    ["CrewAI", ["crewai", "crew ai"], "ag"], ["AutoGen", ["autogen"], "ag"], ["Semantic Kernel", ["semantic kernel"], "ag"],
    ["Hugging Face", ["hugging face", "huggingface", "hf transformers"], "llm"], ["Transformers", ["transformers", "transformer models", "transformer architecture"], "dl"],
    ["Fine-tuning", ["fine-tuning", "fine tuning", "finetuning", "fine-tune", "fine tune", "finetune", "sft"], "llm"],
    ["LoRA", ["lora", "qlora", "peft"], "llm"], ["RLHF", ["rlhf", "dpo", "preference tuning"], "llm"],
    ["Embeddings", ["embeddings", "embedding", "embedding models", "vector embeddings"], "rag"],
    ["Vector database", ["vector database", "vector databases", "vector db", "vector dbs", "vector store", "vector stores", "vector search"], "rag"],
    ["Pinecone", ["pinecone"], "rag"], ["Weaviate", ["weaviate"], "rag"], ["Chroma", ["chroma", "chromadb"], "rag"], ["FAISS", ["faiss"], "rag"],
    ["Milvus", ["milvus"], "rag"], ["Qdrant", ["qdrant"], "rag"], ["pgvector", ["pgvector"], "rag"],
    ["Semantic search", ["semantic search", "hybrid search", "bm25"], "srch"], ["Re-ranking", ["re-ranking", "reranking", "reranker", "rerankers", "cross-encoder"], "srch"],
    ["Chunking", ["chunking", "chunk"], "rag"], ["Knowledge graph", ["knowledge graph", "knowledge graphs", "neo4j"], "rag"],
    ["LLM evaluation", ["evals", "llm evaluation", "evaluation", "llm-as-a-judge", "llm as a judge", "ragas", "deepeval"], "ev"],
    ["Guardrails", ["guardrails", "guardrail", "prompt injection", "red teaming"], "sec"],
    ["LLMOps", ["llmops", "llm ops"], "ev"], ["MLOps", ["mlops", "ml ops"], "ops"], ["Observability", ["observability", "langsmith", "langfuse", "arize", "tracing"], "ev"],
    ["MLflow", ["mlflow"], "ops"], ["Weights & Biases", ["weights & biases", "weights and biases", "wandb", "w&b"], "ops"],
    ["vLLM", ["vllm", "tgi", "text generation inference"], "inf"], ["Ollama", ["ollama", "llama.cpp"], "inf"],
    ["Quantization", ["quantization", "quantisation", "gguf", "awq", "gptq"], "inf"], ["Model serving", ["model serving", "inference optimization", "inference"], "inf"],
    ["OpenAI API", ["openai", "gpt-4", "gpt-4o", "gpt", "chatgpt", "azure openai"], "gen"], ["Claude", ["claude", "anthropic"], "gen"],
    ["Gemini", ["gemini", "vertex ai", "vertex"], "gcp"], ["Llama", ["llama", "llama 3", "llama3", "mistral", "open-source llms", "open source llms"], "llm"],
    ["AWS Bedrock", ["bedrock", "aws bedrock", "amazon bedrock"], "gen"], ["SageMaker", ["sagemaker", "aws sagemaker"], "ops"],
    ["Machine learning", ["machine learning", "ml"], "ml"], ["Deep learning", ["deep learning", "neural networks", "neural network"], "dl"],
    ["NLP", ["nlp", "natural language processing"], "nlp"], ["Computer vision", ["computer vision", "image recognition", "object detection"], "cv"],
    ["Multimodal", ["multimodal", "multi-modal", "vision-language", "vlm", "vlms"], "gen"], ["Reinforcement learning", ["reinforcement learning"], "rl"],
    ["PyTorch", ["pytorch", "torch"], "dl"], ["TensorFlow", ["tensorflow", "keras"], "dl"], ["scikit-learn", ["scikit-learn", "sklearn", "scikit learn"], "ml"],
    ["Pandas", ["pandas"], "ml"], ["NumPy", ["numpy"], "ml"], ["Statistics", ["statistics", "statistical modeling", "probability"], "math"],
    ["Python", ["python", "python3"], "py"], ["Java", ["java"], null], ["TypeScript", ["typescript"], null], ["JavaScript", ["javascript", "js"], null],
    ["Go", ["golang"], null], ["SQL", ["sql"], null], ["FastAPI", ["fastapi", "fast api"], "py"], ["Flask", ["flask"], "py"], ["Django", ["django"], "py"],
    ["Streamlit", ["streamlit", "gradio"], "py"], ["REST APIs", ["rest api", "rest apis", "restful", "rest"], "hld"], ["Microservices", ["microservices", "microservice"], "hld"],
    ["System design", ["system design", "distributed systems", "scalable systems"], "sd"],
    ["Docker", ["docker", "containers", "containerization"], "ops"], ["Kubernetes", ["kubernetes", "k8s", "eks", "aks", "gke"], "ops"],
    ["CI/CD", ["ci/cd", "cicd", "continuous integration", "github actions", "jenkins"], "ops"], ["Terraform", ["terraform", "infrastructure as code"], "ops"],
    ["AWS", ["aws", "amazon web services", "lambda"], null], ["Azure", ["azure", "microsoft azure", "azure ai", "azure ml"], null], ["GCP", ["gcp", "google cloud", "google cloud platform"], "gcp"],
    ["PostgreSQL", ["postgresql", "postgres"], null], ["MongoDB", ["mongodb", "mongo"], null], ["Redis", ["redis"], null], ["NoSQL", ["nosql"], null],
    ["Kafka", ["kafka"], null], ["MySQL", ["mysql"], null], ["Spring Boot", ["spring boot", "spring"], null], ["JUnit", ["junit", "mockito"], null], ["Hibernate", ["hibernate", "jpa"], null], ["Spark", ["spark", "pyspark"], null], ["Airflow", ["airflow"], null], ["Databricks", ["databricks"], null],
    ["Git", ["git", "github", "gitlab"], null], ["Linux", ["linux", "bash"], null], ["React", ["react", "reactjs", "react.js"], null], ["Node.js", ["node.js", "nodejs", "node"], null],
    ["Agile", ["agile", "scrum"], null], ["Unit testing", ["unit testing", "pytest", "test automation", "tdd"], null], ["Data pipelines", ["data pipelines", "data pipeline", "etl"], null]
  ];
  var ALIAS = {};
  DICT.forEach(function (d, i) { d[1].concat([d[0].toLowerCase()]).forEach(function (v) { if (!(v in ALIAS)) ALIAS[v] = i; }); });
  // words that are too generic to report as missing keywords
  var GENERIC = new Set(("experience years year team teams work working strong ability skills skill knowledge understanding role candidate candidates job company "
    + "using use build building develop developing development design designing solutions solution systems system product products business customers customer "
    + "including across within must required preferred plus good great excellent environment opportunity responsibilities requirements qualifications "
    + "degree bachelor master related field equivalent including etc new help support clients client data well also join looking hands-on hands like "
    + "communication written verbal collaborate collaboration stakeholders minimum least highly fast-paced best practices practices high quality time "
    + "projects project problem problems tools tool platform platforms services service applications application engineer engineers engineering senior "
    + "junior lead years' ideal nice bonus benefits salary location bangalore bengaluru india remote hybrid office apply people make take part key "
    + "responsible end-to-end end world real production scale large small level more other our your their who will can may should need needs "
    + "familiarity familiar exposure proven track record demonstrated deep solid proficiency proficient expert expertise").split(/\s+/));

  /* ---------- helpers ---------- */
  function has(term, text) { try { return E.keywordInText(term, text); } catch (e) { return text.toLowerCase().indexOf(term.toLowerCase()) >= 0; } }
  function countIn(term, text) {
    var t = term.toLowerCase().replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
    var m = text.toLowerCase().match(new RegExp("(?:^|[^\\p{L}\\p{N}_])" + t + "(?![\\p{L}\\p{N}_])", "gu"));
    return m ? m.length : 0;
  }
  function variantsOf(k) {
    if (k.dict != null) return DICT[k.dict][1].concat([DICT[k.dict][0].toLowerCase()]);
    var v = [k.key].concat(E.getSynonyms(k.key) || []);
    if (/s$/.test(k.key) && k.key.length > 4) v.push(k.key.slice(0, -1)); else v.push(k.key + "s");
    return v;
  }
  function inResume(k, text) { return variantsOf(k).some(function (v) { return v.length > 1 && has(v, text); }); }

  /* ---------- job description ---------- */
  function readJD(jd) {
    var lines = jd.split(/\n/), mode = "req", lineMode = [];
    lines.forEach(function (l) {
      var low = l.toLowerCase().trim();
      if (/^(.{0,40})(preferred|nice[- ]to[- ]have|good[- ]to[- ]have|bonus|plus points|desirable|added advantage)\b/.test(low) && low.length < 70) mode = "pref";
      else if (/^(.{0,40})(requirements|required|must[- ]have|what you('ll)? need|qualifications|responsibilities|what you will do|about the role|skills)\b/.test(low) && low.length < 70) mode = "req";
      var lm = mode;
      if (/\b(nice to have|good to have|is a plus|a plus\b|preferred|bonus|optional)\b/.test(low)) lm = "pref";
      if (/\b(must|required|mandatory|essential)\b/.test(low)) lm = "req";
      lineMode.push(lm);
    });
    var found = {}, list = [];
    function add(k) { if (found[k.key]) return; found[k.key] = k; list.push(k); }
    // 1. curated GenAI / tech dictionary
    DICT.forEach(function (d, i) {
      var n = 0, req = false, pref = false;
      d[1].concat([d[0].toLowerCase()]).forEach(function (v) {
        lines.forEach(function (l, li) { var c = countIn(v, l); if (c) { n += c; if (lineMode[li] === "pref") pref = true; else req = true; } });
      });
      if (n) add({ key: d[0].toLowerCase(), label: d[0], dict: i, n: n, req: req, w: 1 });
    });
    // 2. skills found by the open skills taxonomy
    var pj = E.parseJobDescription(jd);
    (pj.extractedSkills || []).forEach(function (s) {
      var low = s.toLowerCase();
      if (ALIAS[low] != null) return;
      var canon = E.getCanonical(low);
      if (ALIAS[canon] != null || found[canon]) return;
      var req = pj.preferredSkills.indexOf(s) < 0;
      add({ key: canon, label: canon.length <= 4 ? canon.toUpperCase() : canon.replace(/\b\w/g, function (c) { return c.toUpperCase(); }), dict: null, n: countIn(low, jd) || 1, req: req, w: 1 });
    });
    // 3. other repeated terms in the posting
    var freq = {};
    E.extractKeywords(jd).forEach(function (t) {
      if (GENERIC.has(t) || E.STOP_WORDS.has(t) || t.length < 3 || /^\d/.test(t)) return;
      if (ALIAS[t] != null || ALIAS[t.replace(/s$/, "")] != null) return;
      var canon = E.getCanonical(t);
      if (found[canon] || found[t]) return;
      var c = countIn(t, jd); if (c >= 2) freq[t] = c;
    });
    Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 10).forEach(function (t) {
      add({ key: t, label: t, dict: null, n: freq[t], req: false, w: 0.5, other: true });
    });
    var anyReq = list.some(function (k) { return k.req && !k.other; });
    if (!anyReq) list.forEach(function (k) { if (!k.other) k.req = true; });
    list.sort(function (a, b) { return (b.req - a.req) || (b.w - a.w) || (b.n - a.n); });
    return { list: list.slice(0, 45), info: pj };
  }

  /* ---------- resume ---------- */
  var BUL = /^\s*(?:[-–•*·▪►➤○●◦■□✓✔]|\d+[.)])\s*/;
  function readResume(text) {
    var pr = E.parseResumeText(text), r = pr.resume;
    var types = {}, last = null;
    // the parser can mistake a job-title line after a blank line for a new heading: keep it in the section above
    r.sections.forEach(function (s) {
      var ty = s.type;
      if (ty === "unknown" && last && last !== "contact" && s.header && s.header !== s.header.toUpperCase()) ty = last;
      types[ty] = (types[ty] || "") + "\n" + (ty !== s.type ? s.header + "\n" : "") + s.content; last = ty;
    });
    // fallback header scan: one-line headings that the parser missed (e.g. "WORK EXPERIENCE:")
    var lines = text.split("\n");
    lines.forEach(function (l) {
      var t = l.trim().replace(/[:\-_|]+$/, "").toLowerCase();
      if (t.length > 40) return;
      if (/^(work |professional |relevant )?(experience|employment( history)?|work history|career history|internships?)$/.test(t)) types.experience = types.experience || " ";
      if (/^(education|academic|qualifications|academics|education & certifications)/.test(t)) types.education = types.education || " ";
      if (/^(technical |core |key )?(skills|competencies|tech stack|technologies|toolkit)/.test(t)) types.skills = types.skills || " ";
      if (/^(professional )?(summary|profile|objective|about me)$/.test(t)) types.summary = types.summary || " ";
    });
    var expText = (types.experience || "") + "\n" + (types.projects || "");
    var src = expText.trim().length > 40 ? expText : text;
    var bl = src.split("\n").map(function (l) { return l.trim(); }).filter(Boolean), bullets = [];
    var marked = bl.filter(function (l) { return BUL.test(l); });
    if (marked.length >= 3) bullets = marked.map(function (l) { return l.replace(BUL, ""); });
    else bullets = bl.filter(function (l) { return l.split(/\s+/).length >= 7 && !E.extractDateRanges(l).length; });
    bullets = bullets.filter(function (b) { return b.split(/\s+/).length >= 4; });
    var contact = E.extractContact(lines);
    var head = lines.slice(0, 20).join(" ");
    if (!contact.phone) { var pm = head.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}/); if (pm && pm[0].replace(/\D/g, "").length >= 10) contact.phone = pm[0]; }
    if (!contact.email) { var em = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/); if (em) contact.email = em[0]; }
    if (!contact.linkedin && /linkedin/i.test(text)) contact.linkedin = "linkedin";
    var dates = E.extractDateRanges(types.experience && types.experience.trim() ? types.experience : text);
    return { r: r, types: types, bullets: bullets, contact: contact, dates: dates, words: r.metadata.wordCount, lines: lines };
  }

  /* ---------- layout heuristics from text order (works for pasted text too) ---------- */
  function layoutHints(text, lines) {
    var out = [];
    var nonEmpty = lines.filter(function (l) { return l.trim(); });
    var gapLines = nonEmpty.filter(function (l) { return /\S(?: {4,}|\t+)\S/.test(l); }).length;
    var pipeLines = nonEmpty.filter(function (l) { return (l.match(/\|/g) || []).length >= 2; }).length;
    var tiny = nonEmpty.filter(function (l) { return l.trim().split(/\s+/).length <= 2; }).length;
    var heads = /^(experience|education|skills|projects|summary|certifications)\b.*\b(experience|education|skills|projects|summary|certifications)$/i;
    var twoHeads = nonEmpty.some(function (l) { return heads.test(l.trim()) && l.trim().split(/\s+/).length <= 6; });
    if (twoHeads || (nonEmpty.length > 15 && gapLines / nonEmpty.length > 0.15)) out.push("cols");
    if (pipeLines >= 4) out.push("table");
    if (nonEmpty.length > 25 && tiny / nonEmpty.length > 0.45) out.push("frag");
    return out;
  }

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
      tc.items.forEach(function (it) { if (it.str && it.str.trim()) items.push({ t: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) || 10, p: p }); });
    }
    items.sort(function (a, b) { return a.p - b.p || (Math.abs(a.y - b.y) > 3 ? b.y - a.y : a.x - b.x); });
    var lines = [], cur = [];
    function flush() { if (!cur.length) return; cur.sort(function (a, b) { return a.x - b.x; }); var s = cur[0].t; for (var j = 1; j < cur.length; j++) { var g = cur[j].x - (cur[j - 1].x + cur[j - 1].w); s += (g > cur[j].h * 3 ? "    " : g > cur[j].h * 0.2 ? " " : "") + cur[j].t; } lines.push(s.replace(/\s+$/, "")); cur = []; }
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

  /* ---------- scoring ---------- */
  var VERB_HINT = /^(responsible for|worked on|involved in|helped|assisted|participated|duties included|tasked with)\b/i;
  function check(resumeText, jd) {
    var R = readResume(resumeText), hasJD = jd.trim().length > 40;
    var J = hasJD ? readJD(jd) : { list: [], info: null };
    var matched = [], missing = [];
    J.list.forEach(function (k) { (inResume(k, resumeText) ? matched : missing).push(k); });
    var wTot = 0, wHit = 0; J.list.forEach(function (k) { wTot += k.w; }); matched.forEach(function (k) { wHit += k.w; });
    var kwScore = wTot ? Math.round(100 * wHit / wTot) : 0;
    var req = J.list.filter(function (k) { return k.req; }), reqHit = req.filter(function (k) { return matched.indexOf(k) >= 0; });
    var reqScore = req.length ? Math.round(100 * reqHit.length / req.length) : kwScore;

    var layout = layoutHints(resumeText, R.lines), pdf = PDF && PDF.text === resumeText ? PDF : null;
    var cols = (pdf && pdf.cols) || layout.indexOf("cols") >= 0, tables = (pdf && pdf.tables) || layout.indexOf("table") >= 0;
    var fmt = E.scoreFormatting({ resumeText: resumeText, hasMultipleColumns: cols, hasTables: tables, hasImages: !!(pdf && pdf.images), pageCount: pdf ? pdf.pages : Math.max(1, Math.ceil(R.words / 550)), wordCount: R.words }, 1);
    var t = R.types, secMiss = [];
    if (!t.experience && !t.projects) secMiss.push("Experience"); if (!t.education) secMiss.push("Education"); if (!t.skills) secMiss.push("Skills");
    var secScore = Math.max(0, 100 - (secMiss.indexOf("Experience") >= 0 ? 40 : 0) - (secMiss.indexOf("Skills") >= 0 ? 30 : 0) - (secMiss.indexOf("Education") >= 0 ? 20 : 0) - (t.summary ? 0 : 10));
    var fmtScore = Math.round((fmt.score + secScore) / 2);

    var ex = E.scoreExperience(R.bullets), nb = ex.totalBullets;
    var c = R.contact, conScore = (c.email ? 40 : 0) + (c.phone ? 35 : 0) + (c.linkedin ? 25 : 0);
    var dateScore = R.dates.length >= 2 ? (R.dates.some(function (d) { return /-\d{2}$/.test(d.start || ""); }) ? 100 : 80) : R.dates.length === 1 ? 65 : (t.experience ? 15 : 40);
    var w = R.words, lenScore = w >= 400 && w <= 900 ? 100 : (w >= 300 && w < 400) || (w > 900 && w <= 1200) ? 80 : (w >= 180 && w < 300) || (w > 1200 && w <= 1600) ? 55 : 25;

    // ATS platform simulation (six common systems, each with its own parsing strictness and weights)
    var plat = [];
    try {
      plat = E.scoreResume({ resumeText: resumeText, resumeSkills: (t.skills || "").split(/[,\n|•·]/).map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean),
        resumeSections: Object.keys(t), experienceBullets: R.bullets, educationText: t.education || "", hasMultipleColumns: cols, hasTables: tables,
        hasImages: !!(pdf && pdf.images), pageCount: pdf ? pdf.pages : Math.max(1, Math.ceil(R.words / 550)), wordCount: R.words,
        jobDescription: hasJD ? J.list.map(function (k) { return k.label; }).join("\n") : "" });
    } catch (e) { plat = []; }
    var platAvg = plat.length ? Math.round(plat.reduce(function (a, b) { return a + b.overallScore; }, 0) / plat.length) : null;
    var platPass = plat.filter(function (x) { return x.passesFilter; }).length;
    var parts = [
      { id: "kw", n: "Keyword match", d: "Job-post terms in your resume", s: kwScore, w: 30, jd: 1, why: hasJD ? matched.length + " of " + J.list.length + " keywords found" : "" },
      { id: "req", n: "Required skills", d: "Must-have skills covered", s: reqScore, w: 20, jd: 1, why: hasJD ? reqHit.length + " of " + req.length + " required skills found" : "" },
      { id: "fmt", n: "Sections and format", d: "Standard headings, readable layout", s: fmtScore, w: 15, why: (secMiss.length ? "Missing: " + secMiss.join(", ") + ". " : "Experience, Education and Skills found. ") + (fmt.issues.length ? fmt.issues.length + " format issue" + (fmt.issues.length > 1 ? "s" : "") : "No layout problems found") },
      { id: "bul", n: "Bullet quality", d: "Action verbs and numbers", s: ex.score, w: 12, why: nb ? ex.actionVerbCount + " of " + nb + " bullets start with an action verb, " + ex.quantifiedBullets + " show a number" : "No bullet points found" },
      { id: "con", n: "Contact details", d: "Email, phone, LinkedIn", s: conScore, w: 8, why: ["email", "phone", "linkedin"].map(function (k) { return (c[k] ? "✓ " : "✗ ") + (k === "linkedin" ? "LinkedIn" : k); }).join(" · ") },
      { id: "len", n: "Length", d: "400 to 900 words reads best", s: lenScore, w: 8, why: w + " words" },
      { id: "plat", n: "ATS platform check", d: "Six common ATS systems simulated", s: platAvg == null ? 0 : platAvg, w: 15, skip: platAvg == null, why: plat.length ? "Passes the filter in " + platPass + " of " + plat.length + " systems" : "" },
      { id: "dat", n: "Dates", d: "Month and year for each role", s: dateScore, w: 7, why: R.dates.length ? R.dates.length + " date range" + (R.dates.length > 1 ? "s" : "") + " found" : "No date ranges found" }
    ];
    var use = parts.filter(function (p) { return (hasJD || !p.jd) && !p.skip; }), tw = 0, sum = 0;
    use.forEach(function (p) { tw += p.w; sum += p.s * p.w; });
    var total = Math.round(sum / tw);

    // warnings
    var warn = [];
    if (pdf && pdf.images) warn.push("The PDF contains pictures or graphics. ATS tools skip text inside images, so keep logos, photos and icon skill bars out.");
    if (cols) warn.push("The text reads like a two-column layout. Many ATS parsers read across columns and mix up your sections. Use one column.");
    if (tables) warn.push("Parts of the resume look like a table. Content inside tables is often dropped or scrambled by ATS parsers.");
    if (layout.indexOf("frag") >= 0) warn.push("Many very short lines: the layout may be splitting sentences apart when parsed. Check that the text reads in order when you copy it out of the PDF.");
    secMiss.forEach(function (s) { warn.push("No \"" + s + "\" section heading found. Use the standard name so the ATS files your content in the right place."); });
    if (pdf && pdf.pages > 2) warn.push("The PDF has " + pdf.pages + " pages. Keep it to 1 page (under 5 years) or 2 pages.");
    if (w < 250) warn.push("Very short resume (" + w + " words). The ATS has little to match against.");
    if (w > 1300) warn.push("Long resume (" + w + " words). Trim older roles to one or two lines.");
    if (!c.email) warn.push("No email address found near the top.");
    if (!c.phone) warn.push("No phone number found near the top.");
    if (!c.linkedin) warn.push("No LinkedIn profile link found.");
    if (t.experience && !R.dates.length) warn.push("No dates found in Experience. ATS filters on years of experience, so give each role a start and end (e.g. Jan 2022 – Present).");
    fmt.issues.forEach(function (i) { if (/special|caps|bullet/.test(i)) warn.push(i.charAt(0).toUpperCase() + i.slice(1) + "."); });
    if (!warn.length) warn.push("OK:No format problems found: single column, standard sections, contact details present.");

    // fixes, most valuable first
    var fixes = [];
    var reqMiss = missing.filter(function (k) { return k.req && !k.other; });
    if (reqMiss.length) fixes.push("<b>Add the required skills you have:</b> " + reqMiss.slice(0, 8).map(function (k) { return esc(k.label); }).join(", ") + ". Put each in Skills and in one bullet that shows where you used it. Skip any you have not used.");
    else if (hasJD && missing.length) fixes.push("<b>Cover more of the job's words:</b> " + missing.slice(0, 8).map(function (k) { return esc(k.label); }).join(", ") + ", where they are true for you.");
    if (cols || tables) fixes.push("<b>Move to a single-column layout without tables.</b> Text boxes, side panels and tables are the most common reason an ATS reads a resume out of order.");
    if (secMiss.length) fixes.push("<b>Add standard section headings:</b> " + secMiss.join(", ") + ". Avoid creative names like \"My journey\" or \"What I bring\".");
    if (nb && ex.quantifiedBullets / nb < 0.4) fixes.push("<b>Add numbers to your bullets.</b> Only " + ex.quantifiedBullets + " of " + nb + " show a result. Example: \"Built a RAG assistant\" becomes \"Built a RAG assistant over 12,000 documents that cut answer time from 6 minutes to 40 seconds\".");
    var weak = R.bullets.filter(function (b) { return VERB_HINT.test(b); });
    if (nb && (ex.actionVerbCount / nb < 0.6 || weak.length)) fixes.push("<b>Start each bullet with an action verb</b> (built, led, cut, shipped, automated)." + (weak.length ? " For example, rewrite \"" + esc(weak[0].slice(0, 70)) + (weak[0].length > 70 ? "…" : "") + "\" to start with what you did." : ""));
    if (!nb) fixes.push("<b>Write your experience as bullet points.</b> 3 to 6 per role, each one action plus result.");
    var cm = []; if (!c.email) cm.push("email"); if (!c.phone) cm.push("phone"); if (!c.linkedin) cm.push("LinkedIn URL");
    if (cm.length) fixes.push("<b>Add your " + cm.join(", ") + "</b> as plain text in the first lines, not in the page header or an icon.");
    if (t.experience && R.dates.length < 2) fixes.push("<b>Date every role</b> with month and year (Mar 2021 – Present) so the ATS can count your years of experience.");
    if (lenScore < 80) fixes.push(w < 400 ? "<b>Add detail:</b> projects with links, tools used and results. Aim for 400 to 900 words." : "<b>Cut it down</b> to the last 8 to 10 years and the work that matches this job.");
    if (fixes.length < 3) fixes.push("<b>Use the job title from the posting</b> in your headline under your name, if it matches what you do.");
    if (fixes.length < 3) fixes.push("<b>Save a copy per application.</b> Reorder Skills so the job's must-haves come first.");
    if (fixes.length < 3) fixes.push("<b>Export as a text PDF</b> from Word, Google Docs or the resume builder, never a scan or a photo.");

    return { total: total, plat: plat, parts: use, matched: matched, missing: missing, warn: warn, fixes: fixes.slice(0, 6), hasJD: hasJD };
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
    // learning map
    var bySub = {};
    res.missing.forEach(function (k) { var sk = k.dict != null ? DICT[k.dict][2] : null; if (!sk || !S[sk]) return; (bySub[sk] = bySub[sk] || []).push(k.label); });
    var keys = Object.keys(bySub);
    $("learnList").innerHTML = keys.length ? keys.map(function (sk) { var sub = S[sk]; return '<div class="lr"><a href="https://gyaanstack.com/' + sub[0] + '/" data-learn>' + esc(sub[1]) + '</a>' + (sub[2] ? '<i>Free subject</i>' : "") + '<span>for ' + esc(bySub[sk].join(", ")) + '</span></div>'; }).join("")
      : '<p class="hint" style="margin:0">' + (res.hasJD ? "No GenAI or ML skill gaps found in this job post. Keep sharpening with the library and interview practice." : "Paste a job description to see which skills to learn.") + '</p>';
    document.querySelectorAll("#learn a, #ctaLearnTop").forEach(function (a) { a.onclick = function () { gc("ats-learn"); }; });
    // hand-off to the builder
    try { sessionStorage.setItem("gsa_ats_hint", JSON.stringify({ missing: res.missing.slice(0, 20).map(function (k) { return k.label; }), jd: $("jd").value.slice(0, 20000), score: s, t: Date.now() })); } catch (e) {}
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

  var SAMPLE_R = "Priya Sharma\nSenior Software Engineer · Bengaluru\npriya.sharma@example.com · +91 98450 12345 · linkedin.com/in/priyasharma-example\n\nSUMMARY\nBackend engineer with 6 years in Python and Java. For the last 2 years I have built LLM features for a customer-support product used by 300 support agents, from retrieval to evaluation and rollout.\n\nEXPERIENCE\nSenior Software Engineer, Acme Support Cloud\nMar 2022 – Present\n• Built a retrieval-augmented generation assistant over 12,000 help articles using LangChain and pgvector, cutting average handle time by 18%\n• Responsible for prompt templates and the evaluation dashboard used in weekly quality reviews\n• Led the migration of 14 microservices to Kubernetes on AWS, saving ₹40 lakh a year in hosting\n• Worked on FastAPI services for the agent console and its streaming chat endpoint\n• Added PII redaction before every model call after a security review, with zero findings in the next audit\n• Mentored 3 junior engineers through their first production releases\n\nSoftware Engineer, Brightline Payments\nJul 2019 – Feb 2022\n• Developed REST APIs in Java Spring Boot handling 2M requests a day at 99.95% uptime\n• Automated nightly reconciliation with Airflow, removing 6 hours of manual work a week\n• Cut p95 latency of the refunds service from 900 ms to 250 ms by adding Redis caching\n• Wrote integration tests that raised coverage from 40% to 78%\n\nPROJECTS\nSupport ticket triage bot (github.com/priya-example/triage-bot)\n• Classifies incoming tickets with an open-source LLM and routes 70% of them without a human\n\nSKILLS\nPython, Java, FastAPI, Spring Boot, LangChain, LLMs, pgvector, PostgreSQL, Redis, Docker, Kubernetes, AWS, Airflow, Git\n\nEDUCATION\nB.Tech, Computer Science, VIT Vellore, 2019";
  var SAMPLE_J = "Senior GenAI Engineer (Bengaluru, hybrid)\n\nWhat you'll do\nDesign and ship RAG and agentic workflows for enterprise customers. Own evaluation, guardrails and observability for LLM features in production.\n\nRequirements\n- 5+ years of software engineering with Python\n- Hands-on with LLMs, RAG, embeddings and vector databases (pgvector, Pinecone or Weaviate)\n- Experience with LangGraph or similar agent frameworks, and MCP / tool calling\n- LLM evaluation (Ragas, LLM-as-a-judge) and prompt engineering\n- Docker, Kubernetes and AWS (Bedrock a plus)\n\nNice to have\n- Fine-tuning with LoRA\n- vLLM or other model serving\n- Azure OpenAI";

  // shared theme button
  var root = document.documentElement, tb = document.querySelector(".theme-btn");
  if (tb) tb.addEventListener("click", function () { var cur = root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"), next = cur === "dark" ? "light" : "dark"; root.dataset.theme = next; try { localStorage.setItem("gsa-theme", next); } catch (e) {} });
})();
