'use strict';

/* ─── Search index ──────────────────────────────────────────────────────────── */
const SEARCH_INDEX = [
  {
    title: 'BILI: The Law of Cognitive Exergy (1.073B Tokens, Five Accelerators)',
    description: '1.073B BPE domain at 925.21 mean prompt tokens (99.60% A10G holdout) and 60/60 parity across NVIDIA T4/A10G/L40S and Google Cloud TPU v5e/v6e (DOI 10.5281/zenodo.25440872).',
    url: 'research/bili/',
    keywords: 'BILI Cognitive Exergy 1.073B billion tokens TPU v6e v5e L40S A10G T4 xLMP 25440872',
  },
  {
    title: 'EDT-BILI-EXTERNAL-002 Benchmark Record',
    description: 'Consolidated scaling ladder, A10G 1,490-prompt evaluation, and 5-accelerator matched holdout matrix.',
    url: 'benchmarks/edt-bili-external-002/',
    keywords: 'EDT-BILI-EXTERNAL-002 benchmark 1B scaling TPU GPU 25440872',
  },
  {"title": "EXDF converter, viewer and validator", "intent": "EXDF Universal", "description": "Convert PDF, DOCX and Markdown to and from portable EXDF. Open and check supported documents in your browser, without an account.", "keywords": "EXDF Convert", "url": "/convert/"},
  {"title": "PDF to EXDF converter", "intent": "PDF to EXDF", "description": "Make a portable EXDF document from the readable text on up to 40 PDF pages. Keep an exact source copy inside the package if you choose.", "keywords": "EXDF PDF to EXDF", "url": "/convert/pdf-to-exdf/"},
  {"title": "EXDF to PDF converter", "intent": "EXDF to PDF", "description": "Turn a supported EXDF file into a printable PDF. Inspect the result before sharing it. Your document stays in this browser.", "keywords": "EXDF EXDF to PDF", "url": "/convert/exdf-to-pdf/"},
  {"title": "Word to EXDF converter for DOCX files", "intent": "DOCX to EXDF", "description": "Convert a Word document into structured EXDF. Keep headings, simple lists and rectangular tables, with an optional exact source copy.", "keywords": "EXDF DOCX to EXDF", "url": "/convert/docx-to-exdf/"},
  {"title": "EXDF to Word converter", "intent": "EXDF to DOCX", "description": "Create an editable Word file from public EXDF content. The DOCX is a separate copy that you can review and share.", "keywords": "EXDF EXDF to DOCX", "url": "/convert/exdf-to-docx/"},
  {"title": "Markdown to EXDF converter", "intent": "Markdown to EXDF", "description": "Convert UTF-8 Markdown notes into portable EXDF. Keep headings, quotations, simple lists, tables and fenced code blocks.", "keywords": "EXDF Markdown to EXDF", "url": "/convert/markdown-to-exdf/"},
  {"title": "EXDF to Markdown converter", "intent": "EXDF to Markdown", "description": "Download the readable content of a supported EXDF document as UTF-8 Markdown for a repository, notebook or text editor.", "keywords": "EXDF EXDF to Markdown", "url": "/convert/exdf-to-markdown/"},
  {"title": "How to open an EXDF file", "intent": "EXDF file viewer", "description": "Read a portable EXDF file locally. Explore its headings, tables, lists and text without opening a workspace or uploading a file.", "keywords": "EXDF Viewer", "url": "/exdf/viewer/"},
  {"title": "EXDF validator and integrity checker", "intent": "EXDF validator", "description": "Check a portable RC1 file against the document and manifest schemas, recompute integrity digests and inspect signature status.", "keywords": "EXDF Validator", "url": "/exdf/validator/"},
  {"title": "EXDF developer tools, SDK and CLI", "intent": "Build with EXDF", "description": "Read, create and check portable documents without ExergyDocs. Start with a sample and the candidate specification.", "keywords": "EXDF Developers", "url": "/exdf/developers/"},
  {"title": "What is an EXDF file? Format and candidate standard", "intent": "What is an EXDF file?", "description": "EXDF stands for Exergy Document Format. A portable .exdf file combines structured content with a manifest, integrity records and optional signatures.", "keywords": "EXDF Standard", "url": "/exdf/standard/"},
  {"title": "EXDF workflow evaluation for enterprise teams", "intent": "Evaluate EXDF", "description": "Test document exchange with a controlled set of sample files before considering a production integration.", "keywords": "EXDF Enterprise", "url": "/exdf/enterprise/"},
  {
    title: 'ExergyNet Products Portfolio',
    description: 'Complete ExergyNet ecosystem across Intelligence, Communication, Computational Capacity, Digital Economy, and Cryptographic Trust.',
    url: 'products.html',
    keywords: 'products portfolio ExergyNet ExergyCode ExergyMail ExergyDocs ExergySign ExergyDesk Synthetic GPU Vanguard Settlement Authority',
  },
  {
    title: 'ExergyDesk (Desktop Infrastructure & Prover)',
    description: 'Your desktop. Your cryptographic presence. Desktop Prover LNES-03 commercial identity connecting local compute to ExergyNet L0.',
    url: 'exergydesk.html',
    keywords: 'ExergyDesk Desktop Prover LNES-03 zkVM cryptographic presence L0',
  },
  {
    title: 'ExergySign (Document Signing & L0/Base2 Verification)',
    description: 'Sign it. Seal it. Verify it. Digital document signing with standard ExergyNet L0 anchoring and optional paid Base2 anchoring.',
    url: 'exergysign.html',
    keywords: 'ExergySign signature document integrity L0 Base2 anchoring verification',
  },
  {
    title: 'Security & Trust Foundation',
    description: 'Intelligence you can use. Evidence you can verify. Cryptographic integrity, LNES-22 Consequence Boundary, provenance, and settlement.',
    url: 'security.html',
    keywords: 'security trust foundation LNES-22 Consequence Boundary authority cryptographic integrity',
  },
  {
    title: 'ExergyMail (Intelligent Personal & Business Mail)',
    description: 'Email that works with your intelligence. Multi-domain business email, hybrid routing, and governed agents.',
    url: 'exergymail.html',
    keywords: 'ExergyMail email business domains hybrid routing connected agents',
  },
  {
    title: 'Omega Meet (Intelligent WebRTC Meetings)',
    description: 'Connect and collaborate with WebRTC video rooms, guest links, and consent-gated meeting intelligence.',
    url: 'omega-meet.html',
    keywords: 'Omega Meet WebRTC video meetings collaboration AI summaries',
  },
  {
    title: 'ExergyDocs (Structured Documents & EXDF)',
    description: 'Create documents with intelligence, portable .exdf packages, and direct ExergySign workflows.',
    url: 'exergydocs.html',
    keywords: 'ExergyDocs documents EXDF authoring PDF DOCX export',
  },
  {
    title: 'Synthetic GPU Capacity',
    description: 'More intelligence. Same silicon. 3.2691x measured mixed-workload throughput (+2.2691 SGE, -65.54% GPU energy/bundle on single Tesla T4) and interactive SGE fleet calculator.',
    url: 'synthetic-gpu/',
    keywords: 'synthetic GPU SGE capacity multiplier 3.2691x +2.2691 Tesla T4 calculator GPU efficiency EDT-BENCH-008',
  },
  {
    title: 'Platform overview',
    description: 'Persistent state, bounded context, independent authority — ExergyNet platform.',
    url: 'index.html#platform',
    keywords: 'platform overview architecture persistent state bounded context',
  },
  {
    title: 'How ExergyNet works',
    description: 'Four-layer architecture: persistent state → context delivery → model reasoning → authority gate.',
    url: 'index.html#workflow',
    keywords: 'architecture workflow layers N K ratio persistent state context delivery authority gate',
  },
  {
    title: 'Vanguard Memory Node',
    description: 'Local, open-source persistent memory node for MCP agents.',
    url: 'index.html#capabilities',
    keywords: 'VMN vanguard memory node local open source MCP capabilities',
  },
  {
    title: 'The Authority Economy',
    description: 'Autonomous intelligence, consequential execution and the future of cyber insurance — formal execution authority thesis and underwriting research.',
    url: 'research/authority-economy/',
    keywords: 'authority economy cyber insurance LNES-22 autonomous risk ARTEX Munich Re Swiss Re Coalition Beazley underwriting',
  },
  {
    title: 'V5 research paper',
    description: 'Memory Grows. Context Does Not Have To. — ExergyNet at the 100M-token development operating point.',
    url: 'whitepaper.html',
    keywords: 'white paper research V5 101M 220.5x retrieval speedup authority',
  },
  {
    title: 'ExergyCode (1.0.0-exergycode.4-009e.2-adopt.1)',
    description: 'Primary AI engineering CLI & TUI for Linux/WSL and Windows. Bring your Codex/Claude Code subscription or use Vanguard Pro/Ultra and BYOK with VMN/xLMP and live USD cost accounting.',
    url: 'exergycode.html',
    keywords: 'exergycode CLI TUI terminal BYOK BYOS codex claude subscription persistent memory RHO VMN vanguard install download',
  },
  {
    title: 'ExergyCode — Install & Checksums',
    description: 'Install ExergyCode 1.0.0-exergycode.4-009e.2-adopt.1 via install.sh (Linux/WSL) or install.ps1 (Windows) with SHA-256 verification.',
    url: 'exergycode.html#install',
    keywords: 'ExergyCode install download Linux WSL Windows SHA256 release version',
  },
  {
    title: 'ExergyCode Public Launch Announcement',
    description: 'Official release of ExergyCode 1.0.0-exergycode.4-009e.2-adopt.1, supported providers, connected runtimes, benchmarks, and $2.00 developer credit.',
    url: 'launch-exergycode.html',
    keywords: 'ExergyCode launch announcement release notes Linux Windows Vanguard BYOK BYOS',
  },
  {
    title: 'Agent Continuity',
    description: 'Cross-client continuity and verified local checkpoints across Claude Code, OpenCode, and Codex CLI.',
    url: 'continuity.html',
    keywords: 'continuity claude opencode codex checkpoints handoff local beta Ed25519',
  },
  {
    title: 'Agent Continuity — installation',
    description: 'Install Agent Continuity beta on Linux / Ubuntu WSL2. Version 0.4.0-beta.3.',
    url: 'continuity.html#install',
    keywords: 'continuity install beta 0.4.0 Linux WSL2 npm sha256 checksum',
  },
  {
    title: 'Agent Continuity — trust and privacy',
    description: 'Local-only storage, no cloud account required, Ed25519 checkpoint verification.',
    url: 'continuity.html#trust',
    keywords: 'continuity trust privacy local Ed25519 signatures checkpoint integrity no cloud',
  },
  {
    title: 'ExergyNet Developer Tools',
    description: 'ExergyCode, Vanguard & VMN, and Agent Continuity — unified developer tools on ExergyNet.',
    url: 'index.html#products',
    keywords: 'products ExergyCode Vanguard VMN Continuity developer tools runtime',
  },
  {
    title: 'Legal & Liability Void',
    description: 'Official declaration governing the ExergyNet protocol and EDT INC terms.',
    url: 'legal.html',
    keywords: 'legal liability void edt inc terms protocol',
  },
  {
    title: 'Intellectual Property',
    description: 'Proprietary technology and patent-pending portfolio developed within the Type-II Physics framework. Strategic licensing and development.',
    url: 'intellectual-property.html',
    keywords: 'intellectual property patent pending portfolio licensing strategic engagement type-ii physics sovereign memory',
  },
  {
    title: 'Local memory quickstart',
    description: 'Install Vanguard Memory Node and connect to Claude Desktop or any MCP client.',
    url: 'docs.html',
    keywords: 'quickstart install docs documentation local memory MCP Claude Desktop',
  },
  {
    title: 'Install the memory node',
    description: 'npm install -g vanguard-memory-node — get running in one command.',
    url: 'docs.html#install',
    keywords: 'install npm vanguard memory node setup',
  },
  {
    title: 'Connect to your MCP client',
    description: 'Configure the memory node for Claude Desktop on macOS, Windows, or Windows+WSL2.',
    url: 'docs.html#connect',
    keywords: 'connect MCP client config Claude Desktop macOS Windows WSL2 JSON',
  },
  {
    title: 'Tools reference',
    description: 'vmn_ingest, vmn_search, vmn_recall, vmn_inspect, vmn_list, vmn_stats.',
    url: 'docs.html#tools-reference',
    keywords: 'vmn tools reference ingest search recall inspect list stats delete',
  },
  {
    title: 'V5 key results',
    description: '101M state tokens, 800 median K, 220.5× speedup, 11.3× H200 throughput.',
    url: 'whitepaper.html#results',
    keywords: 'V5 results 101M 800 220.5 11.3 H200 retrieval speedup accuracy',
  },
  {
    title: 'Authority layer — live result',
    description: 'Model accepted adversarial instruction; authority gate rejected the action.',
    url: 'whitepaper.html#authority',
    keywords: 'authority gate adversarial live result independent control proposal execution',
  },
  {
    title: 'Citation and verification',
    description: 'BibTeX citation, PDF SHA-256 checksum, and download links.',
    url: 'whitepaper.html#citation',
    keywords: 'citation bibtex SHA256 checksum download verify PDF',
  },
  {
    title: 'Research & Evidence Center',
    description: 'Published preprints, controlled benchmarks, EPIES-001 standard, and Zenodo/HuggingFace evidence.',
    url: 'research.html',
    keywords: 'research publications EPIES benchmarks Zenodo HuggingFace',
  },
  {
    title: 'EPIES-001 Standard',
    description: 'Persistent Intelligence Evaluation Standard — verifiable benchmark schema and CLI.',
    url: 'epies.html',
    keywords: 'EPIES-001 standard evaluation benchmark validator exergynet-gbench',
  },
  {
    title: 'EDT-BENCH-005-PIQ Competitive Results',
    description: 'Matched-model LongMemEval-S evaluation and 11-arm persistent intelligence comparison.',
    url: 'research-edt-bench-005-piq.html',
    keywords: 'EDT-BENCH-005-PIQ LongMemEval benchmark Mem0 EverMemOS EPIES',
  },
  {
    title: 'Benchmarks Overview',
    description: 'Controlled scaling, throughput, latency, and cost-per-correct-task evidence.',
    url: 'benchmarks.html',
    keywords: 'benchmarks LNES-82C EDT-BENCH-001 EDT-BENCH-003 EDT-BENCH-005',
  },
  {
    title: 'API Integration Reference',
    description: 'Portal REST endpoints, x402 Base Mainnet commerce, and MCP integration.',
    url: 'api-integration.html',
    keywords: 'API REST OpenAI x402 Base Mainnet portal endpoints',
  },
  {
    title: 'SDK & CLI Reference',
    description: 'exergynet Python SDK, exergynet-gbench, VMN MCP, and Omega Carrier SSE.',
    url: 'sdk.html',
    keywords: 'SDK Python pip exergynet gbench MCP VMN',
  },
  {
    title: 'Verification & Proof Status',
    description: 'Verified Base Mainnet contracts, Groth16 V3 receipts, and legacy boundaries.',
    url: 'proof.html',
    keywords: 'proof verification contracts Base Mainnet V3 Groth16 x402',
  },
  {
    title: 'Computational Integrity & Cryptographic Assurance (CICA)',
    description: 'Trust the Mathematics. Verify the Computation. Independent integrity audits, GPU workload assurance, crypto qualification, PQ readiness, EPIES-001 benchmarking, and governed execution.',
    url: 'assurance.html',
    keywords: 'assurance CICA computational integrity cryptographic GPU H200 memcheck racecheck post-quantum SLH-DSA qualification',
  },
  {
    title: 'July 2026 H200 Computational Integrity Report',
    description: 'Retrospective report on GPU-accelerated cryptography: 47 to 0 memory-safety errors, sppark _GS_NTT race localization, and 13m23s CPU Groth16 parity.',
    url: 'research-h200-computational-integrity-2026.html',
    keywords: 'H200 July 2026 computational integrity risc0 sppark Compute Sanitizer Groth16',
  },
  {
    title: 'Enterprise & Strategic Licensing',
    description: 'EDT INC enterprise architecture, sovereign deployment, and custom evaluations.',
    url: 'enterprise.html',
    keywords: 'enterprise EDT INC licensing evaluation sovereign',
  },
  {
    title: 'Neocloud Compute Impact Simulator',
    description: 'Interactive GPU capacity, power, and inference economics simulator + 16-operator register.',
    url: 'neocloud/',
    keywords: 'neocloud simulator coreweave nebius crusoe lambda fluidstack GPU capacity power',
  },
  {
    title: 'CoreWeave Infrastructure Assessment',
    description: 'Personalized ExergyNet compute & capacity release simulation for CoreWeave.',
    url: 'neocloud/coreweave',
    keywords: 'coreweave neocloud GPU simulator 1.7 GW active 4.6 GW contracted',
  },
  {
    title: 'Nebius Infrastructure Assessment',
    description: 'Personalized ExergyNet compute & capacity release simulation for Nebius.',
    url: 'neocloud/nebius',
    keywords: 'nebius neocloud GPU simulator token factory capacity delays',
  },
  {
    title: 'Crusoe Infrastructure Assessment',
    description: 'Personalized ExergyNet compute & energy productivity simulation for Crusoe.',
    url: 'neocloud/crusoe',
    keywords: 'crusoe neocloud GPU simulator 1 GW operational 6 GW contracted',
  },
  {
    title: 'Lambda Infrastructure Assessment',
    description: 'Personalized ExergyNet GPU cloud economics simulation for Lambda.',
    url: 'neocloud/lambda',
    keywords: 'lambda neocloud GPU simulator B200 H100 GB300 NVL72',
  },
  {
    title: 'Fluidstack Infrastructure Assessment',
    description: 'Personalized ExergyNet cluster utilization simulation for Fluidstack.',
    url: 'neocloud/fluidstack',
    keywords: 'fluidstack neocloud GPU simulator bare metal cluster',
  },
  {
    title: 'Infrastructure Technology Partners',
    description: 'Composable infrastructure, CXL memory, and accelerator ecosystem vertical (10-company register).',
    url: 'infrastructure/',
    keywords: 'infrastructure liqid amd nvidia gigaio supermicro cxl composable rocm',
  },
  {
    title: 'LIQID UltraStack x ExergyNet Assessment',
    description: 'Conceptual integration model and 4-arm joint qualification for LIQID UltraStack AMD MI350P.',
    url: 'infrastructure/liqid',
    keywords: 'liqid ultrastack mi350p matrix cxl composable infrastructure rocm',
  },
  {
    title: 'AMD Instinct & ROCm Infrastructure Assessment',
    description: 'AMD Instinct MI350-series & ROCm cross-architecture persistent intelligence assessment.',
    url: 'infrastructure/amd',
    keywords: 'amd instinct mi350p mi355x rocm vllm amdsmi',
  },
  {
    title: 'NVIDIA Hopper, Blackwell & Rubin Assessment',
    description: 'ExergyNet NIM/TensorRT-LLM productivity assessment incorporating H200 EVD-001 evidence.',
    url: 'infrastructure/nvidia',
    keywords: 'nvidia h200 blackwell rubin nim tensorrt-llm dcgm',
  },
  {
    title: 'GigaIO FabreX & Gryf Edge Assessment',
    description: 'Composable FabreX and Gryf edge AI inference productivity assessment.',
    url: 'infrastructure/gigaio',
    keywords: 'gigaio fabrex gryf edge composable',
  },
  {
    title: 'Supermicro DCBBS OEM Infrastructure Assessment',
    description: 'Turnkey OEM inference productivity across Supermicro AMD and NVIDIA racks.',
    url: 'infrastructure/supermicro',
    keywords: 'supermicro dcbbs oem server rack',
  },
  {
    title: 'Dell Technologies AI Factory Assessment',
    description: 'Private enterprise AI and PowerEdge lifecycle economics with persistent state.',
    url: 'infrastructure/dell',
    keywords: 'dell poweredge ai factory private ai',
  },
  {
    title: 'HPE Private Cloud AI Assessment',
    description: 'Customer-controlled persistent intelligence for HPE Private Cloud AI and sovereign HPC.',
    url: 'infrastructure/hpe',
    keywords: 'hpe private cloud ai proliant cray sovereign',
  },
  {
    title: 'Cisco UCS & Silicon One AI Assessment',
    description: 'Prompt payload reduction across Cisco UCS AI pods (network physics kept separate).',
    url: 'infrastructure/cisco',
    keywords: 'cisco ucs silicon one nexus ai networking',
  },
  {
    title: 'Lenovo ThinkSystem & ThinkEdge Assessment',
    description: 'Unified persistent intelligence across ThinkSystem and ThinkEdge AI platforms.',
    url: 'infrastructure/lenovo',
    keywords: 'lenovo thinksystem thinkedge neptune ai',
  },
  {
    title: 'MemVerge CXL & MemMachine Assessment',
    description: 'Physical CXL memory tiering vs logical persistent-state overlap and boundaries.',
    url: 'infrastructure/memverge',
    keywords: 'memverge memory machine x cxl memmachine',
  },
  {
    title: 'Enterprise Solutions (Demand-Side Hub)',
    description: 'Computational efficiency, verifiable execution accountability, and state sovereignty across 10 enterprise sectors.',
    url: 'solutions/',
    keywords: 'solutions enterprise regulated financial healthcare pharma agent platforms sovereign robotics',
  },
  {
    title: 'EDT-BENCH-006-AEQ Accountability Benchmark',
    description: '12-suite pre-registered accountability & evidence qualification (0/20 Arm B persuasion breaches).',
    url: 'research-edt-bench-006-aeq.html',
    keywords: 'bench-006 aeq authority lnes-22 persuasion tampering reconstruction',
  },
  {
    title: 'Regulated Enterprise Authority Assessment',
    description: 'Interactive 8-control Agent Authority & Evidence Readiness Assessment.',
    url: 'solutions/regulated-enterprise',
    keywords: 'regulated enterprise authority assessment audit governance',
  },
  {
    title: 'Enterprise Agent Platforms Economics',
    description: 'Agent platform token, lifecycle memory overhead & cost-per-correct-task simulator.',
    url: 'solutions/agent-platforms',
    keywords: 'agent platforms servicenow salesforce uipath crewai economics simulator',
  },
  {
    title: 'Edge Witness & Desktop Prover (LNES-06 / LNES-03)',
    description: 'Verified Android APK (v2.30.11), archived Desktop Prover (v1.2.0), SHA-256 integrity, and simulated demos.',
    url: 'lnes06.html',
    keywords: 'lnes06 edge witness desktop prover apk msi exe sha256 downloads',
  },
  {
    title: 'ExergyCode CLI & TUI',
    description: 'Developer engineering runtime with managed Vanguard inference, VMN memory, and connected Codex/Claude runtimes.',
    url: 'exergycode.html',
    keywords: 'exergycode cli tui install linux windows vanguard vmn',
  },
  {
    title: 'L0 Enterprise Explorer',
    description: 'Live Testnet and Mainnet L0 sequencer telemetry and transaction receipt viewer.',
    url: 'explorer.html',
    keywords: 'explorer l0 sequencer transactions telemetry receipts',
  },
  {
    title: '10-Vector Job Orderbook',
    description: 'Deterministic 10-vector (0x01–0x0A) agent job schema and pricing model reference.',
    url: 'orderbook.html',
    keywords: 'orderbook 10-vector schema opcode pricing lnes-06',
  },
  {
    title: 'Ghost-Witness (LNES-05)',
    description: 'Logical consistency checking layer and CLC public verifier for AI agent conversations.',
    url: 'ghost-witness.html',
    keywords: 'ghost-witness lnes-05 clc verifier consistency audit',
  },
  {
    title: 'On-Premise Voice Stack',
    description: 'Local GPU-accelerated Whisper STT, structured extraction, and Piper TTS voice pipeline.',
    url: 'voice.html',
    keywords: 'voice whisper stt piper tts on-premise hipaa twilio websocket',
  },
  {
    title: 'Certificate of Physical Presence',
    description: 'Cryptographic witness record schema binding physical address, sensors, and timestamp.',
    url: 'certificate_physical_presence.html',
    keywords: 'physical presence certificate schema witness gps nfc',
  },
  {
    title: 'EDT-BENCH-009 R3: Amazon Ergo 1.0 GEN0',
    description: 'Disjoint N=30 LongMemEval evaluation with unmodified VMN@2.1.2 (20.88x lower $/correct).',
    url: 'research-edt-bench-009-ergo.html',
    keywords: 'bench-009 ergo gen0 vmn 2.1.2 benchmark',
  },
  {
    title: 'EDT-BENCH-011: Context-to-Correctness (C2C)',
    description: 'Context-to-Correctness evaluation across long-horizon reasoning baselines.',
    url: 'research-edt-bench-011-c2c.html',
    keywords: 'bench-011 c2c context correctness benchmark',
  },
  {
    title: 'EDT-BENCH-012: Physical AI Infrastructure',
    description: 'Physical AI and embodied agent telemetry benchmark.',
    url: 'research-edt-bench-012-physai.html',
    keywords: 'bench-012 physical ai robotics infrastructure benchmark',
  },
  {
    title: 'EDT-BENCH-013: Production GEN1 Multi-Drone NatureSwarm',
    description: 'Authenticated production GEN1 RescueEnv multi-drone swarm benchmark with fail-closed LNES-22 enforcement.',
    url: 'research-edt-bench-013-natureswarm.html',
    keywords: 'bench-013 natureswarm drone gen1 lnes-22 benchmark',
  },
  {
    title: 'ExergyNet State of AI 2027: The Emergence of Persistent Intelligence',
    description: 'Inaugural annual outlook on persistent intelligence, autonomous agent economics, long-horizon reliability, physical AI, and 12 forecasts for 2027.',
    url: 'research/state-of-ai/2027',
    keywords: 'state of ai 2027 persistent intelligence openrouter psival iea forecasts simulator',
  },
  {
    title: 'Research Publications & Consolidated DOI Registry',
    description: 'Complete Order-M-cleared publication catalog with Zenodo DOIs, DataCite links, and NIH/NLM Dataset Catalog entries.',
    url: 'research/publications/',
    keywords: 'publications doi zenodo datacite nlm catalog benchmark index',
  },
  {
    title: 'Research Standards & Interoperability (EPIES-001)',
    description: 'Open Draft 2020-12 evaluation standards and Track F executable cognition specification.',
    url: 'research/standards/',
    keywords: 'standards epies-001 track f interoperability validator schema',
  },
  {
    title: 'EDT-BENCH-010: nvdriver v0.2.0 Tesla T4 Qualification',
    description: 'Independent qualification of nvdriver on Cloud Hyper-V DDA Tesla T4 alongside stock NVIDIA 595.84 baseline.',
    url: 'benchmarks/edt-bench-010/',
    keywords: 'bench-010 nvdriver t4 gpu cuda secure boot',
  },
  {
    title: 'EDT-BENCH-015: History-Independent Scaling & Physical AI',
    description: '100 to 10M event replay and ROS 2 Gazebo + Nav2 closed-loop simulation (AC-02 limit disclosed).',
    url: 'benchmarks/edt-bench-015/',
    keywords: 'bench-015 scaling 10m gazebo physical ai ac-02',
  },
  {
    title: 'EDT-BENCH-022: Memory Indexing & Evidence Preservation',
    description: 'Isolated VMN 2.2.1-rc.2 acceleration (14.52x), 10/10 GEN1 persistence, and 0-suppression fusion.',
    url: 'benchmarks/edt-bench-022/',
    keywords: 'bench-022 vmn 2.2.1 indexing acceleration evidence preservation',
  },
];

function resolveRootHref(url) {
  if (document.body.hasAttribute('data-exdf-page') && !/^(https?:|mailto:|\/|#)/.test(url)) return '/' + url;
  if (/^(https?:|mailto:|\/|#)/.test(url)) return url;
  if (window.location.pathname.indexOf('/research/state-of-ai/2027') === 0) {
    return '../../../' + url;
  }
  if (
    window.location.pathname.indexOf('/benchmarks/') === 0 ||
    window.location.pathname.indexOf('/research/publications') === 0 ||
    window.location.pathname.indexOf('/research/standards') === 0
  ) {
    return '../../' + url;
  }
  if (
    window.location.pathname.indexOf('/neocloud') === 0 ||
    window.location.pathname.indexOf('/infrastructure') === 0 ||
    window.location.pathname.indexOf('/solutions') === 0
  ) {
    return '../' + url;
  }
  return url;
}

/* ─── Search ──────────────────────────────────────────────────────────────── */
function score(item, query) {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  if (item.intent && item.intent.toLowerCase() === q) return 40;
  if (item.intent && item.title.toLowerCase().startsWith(q)) return 25;
  const haystack = (item.title + ' ' + item.description + ' ' + item.keywords).toLowerCase();
  const words = q.split(/\s+/);
  let s = 0;
  for (const w of words) {
    if (item.title.toLowerCase().includes(w)) s += 3;
    else if (item.description.toLowerCase().includes(w)) s += 2;
    else if (haystack.includes(w)) s += 1;
  }
  return s;
}

function renderResults(query) {
  const results = SEARCH_INDEX
    .map(item => ({ item, s: score(item, query) }))
    .filter(r => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 7)
    .map(r => r.item);

  const box = document.querySelector('.search-results');
  if (!box) return;

  if (!results.length) {
    box.innerHTML = '<div class="search-empty">No results for <strong>' + esc(query) + '</strong></div>';
    return;
  }

  box.innerHTML = results.map((item, i) =>
    '<a class="search-result" role="option" href="' + resolveRootHref(item.url) + '" tabindex="0"' +
    (i === 0 ? ' aria-selected="true"' : '') + '>' +
    '<strong>' + esc(item.title) + '</strong>' +
    '<span>' + esc(item.description) + '</span>' +
    '</a>'
  ).join('');
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* ─── Search dialog ──────────────────────────────────────────────────────── */
function initSearch() {
  const dialog = document.getElementById('search-dialog');
  const btn = document.getElementById('search-btn');
  const input = document.getElementById('site-search');
  const escBtn = dialog ? dialog.querySelector('.search-esc') : null;

  if (!dialog || !btn || !input) return;

  function open() {
    dialog.showModal();
    input.value = '';
    document.querySelector('.search-results').innerHTML = '';
    requestAnimationFrame(() => input.focus());
  }

  function close() {
    dialog.close();
  }

  btn.addEventListener('click', open);

  if (escBtn) escBtn.addEventListener('click', close);

  dialog.addEventListener('click', e => {
    if (e.target === dialog) close();
  });

  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (q.length > 1) renderResults(q);
    else document.querySelector('.search-results').innerHTML = '';
  });

  /* keyboard nav */
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...dialog.querySelectorAll('.search-result')];
      if (!items.length) return;
      const current = items.findIndex(el => el.getAttribute('aria-selected') === 'true');
      items.forEach(el => el.removeAttribute('aria-selected'));
      const next = e.key === 'ArrowDown'
        ? (current + 1) % items.length
        : (current - 1 + items.length) % items.length;
      items[next].setAttribute('aria-selected', 'true');
      items[next].focus();
      e.preventDefault();
    }
  });

  /* ⌘K / Ctrl+K */
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      if (dialog.open) close(); else open();
    }
  });
}

/* ─── OS tab switching ──────────────────────────────────────────────────── */
function initOsTabs() {
  document.querySelectorAll('.os-tabs').forEach(group => {
    const tabs = group.querySelectorAll('.os-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const os = tab.dataset.os;
        tabs.forEach(t => {
          t.classList.toggle('active', t.dataset.os === os);
          t.setAttribute('aria-selected', t.dataset.os === os ? 'true' : 'false');
        });
        const container = group.closest('.doc-section') || document;
        container.querySelectorAll('.tab-pane').forEach(pane => {
          const match = pane.id === ('tab-' + os);
          pane.hidden = !match;
          pane.classList.toggle('active', match);
        });
      });
    });
  });
}

/* ─── Copy buttons ──────────────────────────────────────────────────────── */
function initCopy() {
  document.querySelectorAll('.copy-button').forEach(btn => {
    btn.addEventListener('click', () => {
      const text = btn.dataset.copy
        || btn.closest('.code-panel')?.querySelector('code')?.textContent
        || '';
      if (!text) return;
      navigator.clipboard.writeText(text).then(() => {
        const prev = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = prev; }, 1500);
        showToast('Copied to clipboard');
      }).catch(() => {
        showToast('Copy failed — select and copy manually');
      });
    });
  });
}

/* ─── Toast ─────────────────────────────────────────────────────────────── */
function showToast(msg) {
  const el = document.querySelector('.toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.classList.add('visible');
  clearTimeout(el._t);
  el._t = setTimeout(() => {
    el.classList.remove('visible');
    el.hidden = true;
  }, 2200);
}

/* ─── ToC active observer ───────────────────────────────────────────────── */
function initTocObserver() {
  const toc = document.querySelector('.on-this-page');
  if (!toc) return;
  const links = [...toc.querySelectorAll('a[href^="#"]')];
  if (!links.length) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        links.forEach(a => {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
        break;
      }
    }
  }, { rootMargin: '-10% 0px -80% 0px', threshold: 0 });

  links.forEach(a => {
    const id = a.getAttribute('href').replace('#', '');
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

/* ─── Theme toggle (Light/Dark synced via exg-theme) ─────────────────────── */
function initThemeToggle() {
  const root = document.documentElement;
  const btn = document.getElementById('theme-toggle');
  const metaColor = document.getElementById('meta-theme-color');
  const sync = (t) => {
    if (btn) {
      btn.textContent = t === 'light' ? '☾' : '☀';
      btn.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
      btn.title = t === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
    }
    if (metaColor) metaColor.setAttribute('content', t === 'light' ? '#f8fafc' : '#080b12');
  };
  sync(root.getAttribute('data-theme') || 'dark');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = (root.getAttribute('data-theme') || 'dark') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('exg-theme', next); } catch {}
      sync(next);
    });
  }
}

/* ─── Mobile nav toggle ─────────────────────────────────────────────────── */
function initMobileNav() {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('navlinks') || document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('open', !open);
  });
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

/* ─── Docs sidebar mobile toggle ────────────────────────────────────────── */
function initDocsMobile() {
  const btn = document.querySelector('.docs-mobile-btn');
  const sidebar = document.getElementById('docs-sidebar');
  if (!btn || !sidebar) return;
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    sidebar.classList.toggle('open', !open);
  });
}

/* ─── Smooth active sidebar link ────────────────────────────────────────── */
function initSidebarObserver() {
  const nav = document.querySelector('.doc-subnav');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  if (!links.length) return;

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        links.forEach(a => {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
        break;
      }
    }
  }, { rootMargin: '-10% 0px -80% 0px', threshold: 0 });

  links.forEach(a => {
    const id = a.getAttribute('href').replace('#', '');
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
}

/* ─── Init ──────────────────────────────────────────────────────────────── */
function initInquiryLayer() {
  if (document.body.hasAttribute('data-exdf-page')) return;
  if (window.ExergyNetInquiry || document.querySelector('script[src$="inquiry.js"]')) return;
  var appScript = document.querySelector('script[src$="app.js"]');
  var prefix = "";
  if (appScript) {
    var rawSrc = appScript.getAttribute("src") || "";
    var idx = rawSrc.lastIndexOf("/");
    prefix = idx >= 0 ? rawSrc.slice(0, idx + 1) : "";
  }
  var s = document.createElement("script");
  s.src = prefix + "inquiry.js";
  s.defer = true;
  document.head.appendChild(s);
}

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();
  initSearch();
  initOsTabs();
  initCopy();
  initTocObserver();
  initMobileNav();
  initDocsMobile();
  initSidebarObserver();
  initInquiryLayer();
});
