# TrustMesh · a teacher-controlled AI agent network

Choose a textbook chapter and watch a team build an assessment. Every draft has evidence, a second answer and a teacher decision before any credit is awarded. A separate three-agent maths workflow works without an LLM. Use fictional classroom material only.

## Hosted classroom

[Render and Supabase setup](DEPLOY.md) · [Launch the Render Blueprint](https://render.com/deploy?repo=https://github.com/Rafat004/RECEIPT)

## Free OpenRouter inference

Add OPENROUTER_API_KEY to the ignored .env file for local cloud inference. When the key is present, the writer and blind verifier use batched calls to free structured-output models. The verifier prefers a different model. If none is available it may reuse the writer model with a fresh context. No paid fallback is enabled. Selected passages and instructions go to external providers. Use only fictional content. Trust & log shows model IDs and token counts. Server deployment always uses this mode.

## Optional offline textbook model

Set AI_PROVIDER=ollama to explicitly use the local model on your computer. With no key present, the local launcher defaults to Ollama.

Install Ollama on the machine running the hub. Start Ollama and download the local model once with `ollama pull qwen3:4b` (about 2.5 GB). Confirm the exact model tag with `ollama list`. No API keys or hosted inference are required. Initial loading can take several minutes. The model weights are separate from this source archive. For the maths or fixture demonstrations skip this step.

## Run from a clean folder

Tested with Python 3.11. Install packages once with internet access. Run commands in the folder containing run.py.

### Windows PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe run.py serve
```

### macOS or Linux

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pytest -q
.venv/bin/python run.py serve
```

Open [the local classroom](http://127.0.0.1:8000/). Use Ctrl+C in the terminal to stop the server. If port 8000 is busy, add `--port 8090` and open http://127.0.0.1:8090/. Use a single server process per runtime directory.

## First run

1. Under **Create**, select **Use sample chapter** or drop a fictional English text PDF. Limits are 10 MB, 80 pages and 400,000 characters. Scans require prior OCR. Check **Read extracted pages**. The library stores normalized text with page numbers, not the original binary.
2. Choose grade 3–12 and 1–10 questions. Mixed alternates multiple choice with short answer. Medium fills the balance. Topic words prioritize passages. Difficulty and extra instructions are generation targets, not guaranteed learning outcomes. Try three items on a short chapter.
3. Click **Generate assessment**. Follow the actor map and decision log. Atlas ranks candidates, Scholar extracts passages, the writer drafts questions, another agent answers from the passage without the key, and Mentor attaches page-based revision prompts. The model only handles writing and blind answering. Research, coaching, control and score calculations use code.
4. Open **View assessment**. For each question read the cited words, full source page, proposed answer and blind response. Separate model calls can agree on an error. Check for ambiguous options, poor grammar, difficulty and unsupported explanations. **Approve & release** only if suitable. Otherwise decline and create another draft. Contracts expire 30 minutes after assignment. Declined, interrupted and expired work earns nothing.
5. Download the student PDF, teacher key, evidence report and JSON. **Library** shows saved sources and recent assessments. **Trust & log** shows component scores, job references and recent decisions by actor.
6. For the original offline demonstration, open **Agents & maths**. Run a quiz with peer review off. Atlas selects one writer and one solver. Click a worker to inspect its permissions, points and receipts. Try peer review to see a writer sponsor an additional job.
7. Click **Stop all** during a run, then **Resume all**. Pending work stays cancelled. Individual stops are available from each agent profile. A stop prevents credit for late responses but cannot interrupt an Ollama request already computing.
8. Open **Safety checks** to run the isolated demonstrations below.

## Textbook implementation

- documents.py extracts and ranks verbatim normalized passages. It also renders the fictional sample and all three PDF exports.
- router.py uses OpenRouter in hosted mode. inference.py validates results and supports local Qwen 3. The second call sees the passage, question and any options, without an answer label or previous context.
- assessment.py validates citations, distinct items, answer spans and agreement. Rejected drafts can be replaced up to six attempts per item. If no suitable item is found the run is held without penalties. Try fewer questions or a chapter with more self-contained sentences. The approval transaction commits all four worker receipts together.
- The 27 automated tests use controlled responses for model-dependent behavior. Run the walkthrough above separately to test actual inference. The sample and PDF exports use English text. Non-Latin scripts, tables, illustrations and scanned worksheets are outside the supported scope.

## Repeat the demonstrations from a terminal

Use the virtual environment's Python (replace python below with the same interpreter used above). Each command prints JSON with the attempted action, response, scores and outcome. A failed check returns a nonzero exit code.

```sh
python run.py check impersonation
python run.py check fake-reviews
python run.py check bad-work
python run.py check all
```

| Check | What runs | Observed result |
| --- | --- | --- |
| Impersonation | Local verification of Echo's normal signed document against Quill's registered card | Rejected. Both scores stay at 10 because attribution is insufficient. |
| Fake reviews | 1,000 synthetic supporters with assessment points and no direct work budget | Zero bonus. Echo stays at 10. |
| Bad work | Two full local jobs. Echo first sponsors a peer check, then supplies a wrong key. | Echo 20 to 10. Sigma 20 to 10 through recall. Nova completes the replacement. |

The first two cases are isolated verifier and scoring fixtures. They make no live requests. The third runs the normal scheduler with an extra fictional writer. The app has no public review endpoint.

## How it works

- **identity.py** defines owner-approved permissions. Local agents sign action envelopes with Ed25519. A card is tied to the public key. Selection excludes unavailable and same-owner workers, prioritizes fewer confirmed faults, then trust and job count. On every third run job count comes before trust.
- **agents.py** builds seeded word problems. A small supervised nearest-neighbor classifier compares word-pair counts against three labeled examples to identify the numbers. The solver sees text only. Arithmetic and a separate known-answer item are checked independently. This is a constrained offline model.
- **core.py** bounds integers, rejects duplicate equations, and holds ambiguous answers. Each assessment earns 10. Verified Atlas jobs earn 10 each up to 30. A sponsor shares only its direct points in proportion to job counts, up to three jobs per pair and 10 per job. Received bonuses cannot be lent again. Total credit is capped at 100, then halved per confirmed fault. Trust Recall removes outgoing endorsements from a sponsor with a fault, inspired by retracted sources. The sum of all scores is not conserved.
- **store.py and hub.py** keep one active quiz per hub. SQLite records identities, nonces, signed evidence, tasks and receipts. Results commit in one transaction after a final state check. A stopped or interrupted job cannot finish on restart. Start a new quiz after a hold.
- **app.py and web/** serve a local teacher UI. Browser controls poll state. The library shows the latest 30 runs and activity shows the most recent 160 events. Earlier data remains in SQLite.

## Boundaries and optional local model

Standalone mode is a single-user localhost demo. The same trusted process manages the signing keys and hub. Loopback controls assume a trusted machine. Do not expose this server to a public network. Keep the generated .runtime-v3 directory private. It contains local keys, extracted document text, and the SQLite ledger. Use a separate directory from V2. To start a separate classroom, set RECEIPTS_HOME to a fresh directory before launch. Never include runtime files in a submission.

The legacy optional maths rewrite adapter calls a local Ollama endpoint on port 11434. Only enable it with an already installed, fully local model. In PowerShell set `$env:RECEIPTS_MODEL="your-local-model-name"` before launch. The option appears on the dashboard. No model download or cloud call is required. This path was not exercised with a live model. A rewrite can change meaning even if arithmetic matches. Review the wording before use. A stop discards pending results and does not terminate an external inference process.

The local development history and generated artifacts are excluded from the public source repository.
