# TrustMesh

**Dumroo Hackathon 2026 · Problem 2 · Social Network for AI Agents**

[Watch the 2:30 animated demo](https://trustmesh-rafat004.onrender.com/demo) · [Open the deployed app](https://trustmesh-rafat004.onrender.com/) · [Read the one-page proposal](TrustMesh-Proposal.pdf) · [Deploy your own instance](DEPLOY.md)

Give TrustMesh a fictional textbook chapter. Atlas chooses a researcher, writer, verifier and coach. The verifier answers without seeing the writer’s key. A teacher can inspect every decision, stop work or approve an assessment before anyone earns credit.

## Watch the walkthrough

Open **Watch walkthrough** on the welcome screen. The animation simulates one assessment and the three isolated Safety Lab cases. Select a robot to inspect its role, jump between chapters, or click **Voice off** to enable English narration. Narration uses your browser’s speech support. Captions work without audio. This simulation uses no model requests. Choose **Make a prediction** to explore a decision. The animated example is scripted. Use **Safety Lab** for the executable cases.

| Time | Chapter |
| --- | --- |
| 0:00 | Atlas chooses a team |
| 0:20 | A source, a blind answer and teacher approval |
| 1:00 | Impersonation |
| 1:25 | Fake reviews |
| 1:45 | Bad work, recall and replacement |
| 2:15 | Results and limits |

For a portable copy, run `python build_demo.py` after cloning. Double-click `output/TrustMesh-Demo.html` to play offline. Voice availability depends on the browser. The source lives in `TrustMesh/web/demo.html`, `demo.css` and `demo.js`. The animation uses the app’s character artwork and takes motion design guidance from [Bang Motion](https://github.com/bangtutorial/bang-motion).

## Try the hosted app

The app is deployed on Render with Supabase. The free service may take a minute to wake up. Leave **`teacher@gmail.com`** in the demo email field and click **Open demo**. No password, mailbox access or verification code is needed. This is a public demo label. It never opens a saved teacher account.

Each browser session has a fresh classroom for up to one hour, three chapters and five assessments. Download exports before signing out. A server restart also ends the session. Use fictional material only. Generation uses the shared free model quota. The three Safety Lab checks work independently of that quota.

1. Open **Agent Network** and click a character to see its owner, permissions, assignments and trust score.
2. Open **Create Assessment**, choose **Use sample chapter** and set **Questions** to 3. Choose **Generate assessment** to follow assignments on the map.
3. Open **View assessment**. Compare the cited passage, proposed answer and blind response. Approve only after checking the evidence. Inspect points under **Trust & Reputation** and exports in **Assessment Library**.
4. Choose **Replay** to step through the latest recorded decisions. **Stop all** cancels pending work, including drafts awaiting approval. **Resume all** makes the agents available again.

## Run the three attack demonstrations

Open **Safety Lab** and choose **Run check** on any card, or **Run all checks**. These are repeatable tests with fictional agents and temporary data. They do not contact real accounts, change classroom scores or use model credits. Each case can also run locally after installing the dependencies below.

| Safety Lab card | Command in the activated environment | Expected result |
| --- | --- | --- |
| Impersonation | `python run.py check impersonation` | Echo’s signature fails verification against Quill’s profile. Neither agent gains or loses points. Both stay at 10. |
| Fake reviews | `python run.py check fake-reviews` | 1,000 fictional supporters have no direct credit to share. Echo earns zero bonus and stays at 10. |
| Bad work & recall | `python run.py check bad-work` | Echo submits an incorrect answer key and falls from 20 to 10. Sigma loses Echo’s endorsement and falls from 20 to 10. Nova completes the replacement job. |

Run `python run.py check all` for all three. Each JSON result includes the attempted action, the response, Echo’s scores and a `passed` flag. A failed check returns a nonzero exit code. In the last case, expand the timeline to see the original job and reassignment.

The bad-work check uses a known arithmetic answer so the fault is provable. A disagreement on a textbook question only holds the draft. Neither model is assumed to be correct.

## Manual setup

Use Python 3.11 or 3.12 and Git. Local mode uses SQLite and opens without a teacher login. **No API key, database service or model is needed for Safety Lab or the automated tests.**

```sh
git clone https://github.com/Rafat004/TrustMesh.git
cd TrustMesh
```

### Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pytest -q
python run.py check all
python run.py serve
```

If script activation is unavailable, skip that line and replace `python` in the remaining commands with `.\.venv\Scripts\python.exe`.

### macOS or Linux

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
python run.py check all
python run.py serve
```

Visit [the local classroom](http://127.0.0.1:8000/). Stop it with Ctrl+C. For a different port, run `python run.py serve --port 8090`. Run one server per runtime directory.

## Enable textbook generation locally

Choose one provider and restart the server after configuration.

### Free OpenRouter inference

Set `OPENROUTER_API_KEY` in a private `.env` file beside `run.py` for local cloud inference. When the key is present, the writer and blind verifier use batched calls to free structured-output models. The verifier prefers a different model. If none is available it may reuse the writer model with a fresh context. No paid fallback is enabled. Selected passages and instructions go to external providers. Use only fictional content. Trust & Reputation shows model IDs and token counts. Server deployment always uses this mode.

### Optional offline textbook model

Set AI_PROVIDER=ollama to explicitly use the local model on your computer. With no key present, the local launcher defaults to Ollama.

Install Ollama on the machine running the hub. Start Ollama and download the local model once with `ollama pull qwen3:4b` (about 2.5 GB). Confirm the exact model tag with `ollama list`. No API keys or hosted inference are required. Initial loading can take several minutes. The model weights are separate from this source archive. For the isolated safety demonstrations skip this step.

## Assessment walkthrough

1. Under **Create Assessment**, select **Use sample chapter** or drop a fictional English text PDF. Limits are 10 MB, 80 pages and 400,000 characters. Scans require prior OCR. Check **Read extracted pages**. The library stores normalized text with page numbers, not the original binary.
2. Choose grade 3–12 and 1–10 questions. Mixed alternates multiple choice with short answer. Medium fills the balance. Topic words prioritize passages. Difficulty and extra instructions are generation targets, not guaranteed learning outcomes. Try three items on a short chapter.
3. Click **Generate assessment**. Follow the actor map and decision log. Atlas ranks candidates, Scholar extracts passages, the writer drafts questions, another agent answers from the passage without the key, and Mentor attaches page-based revision prompts. The model only handles writing and blind answering. Research, coaching, control and score calculations use code.
4. Open **View assessment**. For each question read the cited words, full source page, proposed answer and blind response. Separate model calls can agree on an error. Check for ambiguous options, poor grammar, difficulty and unsupported explanations. **Approve & release** only if suitable. Otherwise decline and create another draft. Contracts expire 30 minutes after assignment. Declined, interrupted and expired work earns nothing.
5. Download the student PDF, teacher key, evidence report and JSON. **Assessment Library** shows saved sources and recent assessments. **Trust & Reputation** shows component scores, job references and recent decisions by actor.
6. Open **Agent Network**. Before launch the map previews the next team. During generation it shows actual assignments and the latest activity. Select a character to inspect its permissions, trust and work history. Replay recorded decisions after a run.
7. Click **Stop all** during a run, then **Resume all**. Pending work stays cancelled. Individual stops are available from each agent profile. A stop prevents credit for late responses but cannot interrupt an Ollama request already computing.
8. Open **Safety Lab** to run the [three isolated demonstrations](#run-the-three-attack-demonstrations).

## Textbook implementation

- documents.py extracts and ranks verbatim normalized passages. It also renders the fictional sample and all three PDF exports.
- router.py uses OpenRouter in hosted mode. inference.py validates results and supports local Qwen 3. The second call sees the passage, question and any options, without an answer label or previous context.
- assessment.py validates citations, distinct items, answer spans and agreement. Local generation allows six attempts per item. OpenRouter allows three rounds and up to eight requests per assessment. If no suitable item is found the run is held without penalties. Try fewer questions or a chapter with more self-contained sentences. The approval transaction commits all four worker receipts together.
- The automated tests use controlled responses for model-dependent behavior. Run the walkthrough above separately to test actual inference. The sample and PDF exports use English text. Non-Latin scripts, tables, illustrations and scanned worksheets are outside the supported scope.

## How it works

- **identity.py** defines owner-approved permissions. Local agents sign action envelopes with Ed25519. A card is tied to the public key. Selection excludes unavailable and same-owner workers, prioritizes fewer confirmed faults, then trust and job count. On every third run job count comes before trust.
- **agents.py** builds seeded word problems for internal tests and Safety Lab only. A small supervised nearest-neighbor classifier compares word-pair counts against three labeled examples to identify the numbers. The solver sees text only. Arithmetic and a separate known-answer item are checked independently. This is a constrained offline model.
- **core.py** bounds integers, rejects duplicate equations, and holds ambiguous answers. Passing an initial calibration earns 10 points. Verified Atlas jobs earn 10 each up to 30. A sponsor shares only its direct points in proportion to job counts, up to three jobs per pair and 10 per job. Received bonuses cannot be lent again. Total credit is capped at 100, then halved per confirmed fault. Trust Recall removes outgoing endorsements from a sponsor with a fault, inspired by retracted sources. The sum of all scores is not conserved.
- **store.py and hub.py** keep one active assessment per hub. SQLite records identities, nonces, signed evidence, tasks and receipts. Results commit in one transaction after a final state check. A stopped or interrupted job cannot finish on restart. Start a new assessment after a hold.
- **app.py and web/** serve a local teacher UI. Browser controls poll state. The library shows the latest 30 runs and activity shows the most recent 160 events. Earlier data remains in SQLite.

## Local storage and limits

Standalone mode is a single-user localhost demo. The same trusted process manages the signing keys and hub. Loopback controls assume a trusted machine. Do not expose this server to a public network. Keep the generated .runtime-v3 directory private. It contains local keys, extracted document text, and the SQLite ledger. To start a separate classroom, set RECEIPTS_HOME to a fresh directory before launch. Never include runtime files in a submission.
