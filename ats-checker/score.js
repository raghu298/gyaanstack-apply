/* GyaanStack ATS scoring: shared by the ATS checker and the resume builder. */
(function () {
  "use strict";
  var E = window.GSATS;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* ---------- keyword dictionary: canonical, label, variants, subject ---------- */
  var S = {
    gen: ["generative-ai", "Generative AI & Prompting", 1], llm: ["llm-foundations", "LLM Foundations & Training"],
    rag: ["rag", "RAG & Retrieval"], ag: ["agents", "Agents & Agentic AI"], ev: ["evals-llmops", "Evals & LLMOps"],
    ml: ["machine-learning", "Machine Learning & Data Science"], dl: ["deep-learning", "Deep Learning", 1], nlp: ["nlp", "NLP"],
    cv: ["cv", "Computer Vision & 3D Vision"], ops: ["mlops", "MLOps & Deployment"], inf: ["inference-engineering", "LLM Inference Engineering: vLLM & SGLang"],
    py: ["python-engineering", "Python & Engineering"], sd: ["genai-system-design", "GenAI System Design"], hld: ["system-design", "System Design & HLD"],
    sec: ["security", "AI & Application Security"], rl: ["reinforcement-learning", "Reinforcement Learning"], math: ["math-for-ml", "Mathematics for Machine Learning"],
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
    ["Fine-tuning", ["fine-tuning", "fine tuning", "finetuning", "fine-tune", "fine tune", "finetune", "fine-tuned", "fine tuned", "finetuned", "sft"], "llm"],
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
  // a named product proves the category it belongs to (Pinecone on the resume covers "vector databases" in the post)
  var IMPLIED = { "Vector database": ["pinecone", "weaviate", "chroma", "chromadb", "faiss", "milvus", "qdrant", "pgvector"] };
  function inResume(k, text) {
    var v = variantsOf(k).concat(k.dict != null && IMPLIED[DICT[k.dict][0]] || []);
    return v.some(function (x) { return x.length > 1 && has(x, text); });
  }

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
    var pr = String(text || "").trim() ? E.parseResumeText(text) : null, r = pr && pr.resume || { sections: [], metadata: { wordCount: 0 } };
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

  /* ---------- scoring ---------- */
  var VERB_HINT = /^(responsible for|worked on|involved in|helped|assisted|participated|duties included|tasked with)\b/i;
  function check(resumeText, jd, pdf) {
    jd = jd || "";
    var R = readResume(resumeText), hasJD = jd.trim().length > 40;
    var J = hasJD ? readJD(jd) : { list: [], info: null };
    var matched = [], missing = [];
    J.list.forEach(function (k) { (inResume(k, resumeText) ? matched : missing).push(k); });
    var wTot = 0, wHit = 0; J.list.forEach(function (k) { wTot += k.w; }); matched.forEach(function (k) { wHit += k.w; });
    var kwScore = wTot ? Math.round(100 * wHit / wTot) : 0;
    var req = J.list.filter(function (k) { return k.req; }), reqHit = req.filter(function (k) { return matched.indexOf(k) >= 0; });
    var reqScore = req.length ? Math.round(100 * reqHit.length / req.length) : kwScore;
    // keyword stuffing: a job keyword repeated far more often than real bullets ever need does not count extra, it costs
    var stuffed = matched.filter(function (k) { return variantsOf(k).reduce(function (a, v) { return a + (v.length > 1 ? countIn(v, resumeText) : 0); }, 0) >= 12; });
    if (stuffed.length) { kwScore = Math.round(kwScore * 0.7); reqScore = Math.round(reqScore * 0.7); }

    var layout = layoutHints(resumeText, R.lines); pdf = pdf && pdf.text === resumeText ? pdf : null;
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
      { id: "kw", n: "Keyword match", d: "Job-post terms in your resume", s: kwScore, w: 30, jd: 1, why: hasJD ? kwLine({ matched: matched, missing: missing }) : "" },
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
    if (stuffed.length) warn.push("Keyword stuffing: " + stuffed.slice(0, 4).map(function (k) { return k.label; }).join(", ") + " repeated 12 or more times. ATS tools and recruiters mark this down. Mention each skill in Skills and in the bullets where you used it.");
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

  /* one keyword count for both tools: every job keyword, and how many of the required ones (the rest are nice to have) */
  function kwCount(res) {
    var all = res.matched.concat(res.missing), isReq = function (k) { return k.req && !k.other; };
    return { hit: res.matched.length, n: all.length, reqHit: res.matched.filter(isReq).length, req: all.filter(isReq).length };
  }
  function kwLine(res) { var c = kwCount(res); return c.hit + " of " + c.n + " job keywords found" + (c.req ? " (required " + c.reqHit + " of " + c.req + ", nice to have " + (c.hit - c.reqHit) + " of " + (c.n - c.req) + ")" : ""); }
  window.GSATSCORE = { check: check, DICT: DICT, S: S, esc: esc, inResume: inResume, kwCount: kwCount, kwLine: kwLine };
})();
