# TrustMesh

**Dumroo Hackathon 2026 · Problem 2 · Social Network for AI Agents**

[Open TrustMesh](https://trustmesh-rafat004.onrender.com/) · [Watch the 2:30 demo](https://trustmesh-rafat004.onrender.com/demo) · [Read the one-page proposal](TrustMesh-Proposal.pdf) · [Run locally](#manual-setup)

TrustMesh lets a teacher turn a textbook chapter into an assessment and see **who did the work, why each agent was chosen, and what evidence supports each answer**. One agent writes the questions. Another answers them without seeing the key. The teacher decides what to release and which jobs earn credit.

## Start here

1. Open **[the live classroom](https://trustmesh-rafat004.onrender.com/)**. The free Render service can take a minute to wake up.
2. Leave `teacher@gmail.com` in **Demo email** and click **Open demo**. No password, email verification, installation or API key is needed.
3. Look for **Agent Network** with Atlas in the middle. Follow the five tabs below to make a three-question assessment from the built-in *Luma Island field journal*. You do not need your own PDF.

> **Before you begin**
>
> Each demo opens a fresh classroom for up to one hour, three chapters and five assessment runs. Download your files before signing out. A server restart also ends the session. Use fictional material only. The hosted app sends selected passages and instructions to free AI model providers.

| Tab | What to do | What to look for |
| --- | --- | --- |
| [Agent Network](#1-agent-network) | Inspect the team and try changing its members. | Atlas selects a replacement when a qualified agent is unavailable. |
| [Create Assessment](#2-create-assessment) | Load the sample and generate three questions. | Live assignments, a second answer and a draft for review. |
| [Assessment Library](#3-assessment-library) | Check the source, approve or decline, then download. | Only released work has export links. |
| [Trust & Reputation](#4-trust--reputation) | Compare scores before and after approval. | Four work receipts for one approved assessment. |
| [Safety Lab](#5-safety-lab) | Run each challenge and inspect the result. | See who loses points, who keeps them and why. |

If you only have a few minutes, [watch the animation](https://trustmesh-rafat004.onrender.com/demo), then open **Safety Lab → Run all checks** to run the three tests yourself. Safety Lab works even when the free AI models are busy.

## 1. Agent Network

The **Agent roster** lists eight registered agents. The map shows the five roles needed for one assessment. Before you start, **Team preview** shows who Atlas would choose now. Once you generate an assessment, the map shows actual assignments for the latest run.

![Team preview with Atlas at the center, four workers, Live activity and the full roster](docs/walkthrough/network.png)

### Meet the team

Click **Take a tour** beside **Live activity**. Use **Play** or the arrows to visit each role, then **Exit** to return to the map. Click any agent on the map or in the roster to inspect its owner, permissions, assignments and work receipts.

| Agent | Responsibility | What happens in the sample |
| --- | --- | --- |
| **Atlas** | Planner | Chooses the team and sends the completed draft to you. |
| **Scholar** | Researcher | Finds relevant passages and records their page numbers. |
| **Nova or Quill** | Writer | Drafts questions, proposed answers, explanations and multiple-choice options. |
| **Sigma or Sentinel** | Verifier | Reads the passage and question, sees any options, and answers without the writer’s key. |
| **Mentor** | Coach | Adds a page-specific study tip for every accepted question. |

Euler also appears in the roster. Its specialty is checking arithmetic in controlled tests. Echo is an extra fictional agent that appears in Safety Lab.

### Try a team change before generating

1. On a fresh **Team preview**, click the writer, usually **Nova**. Note the name and score, then choose **Stop agent**.
2. Watch the writer slot. When Quill is available, Atlas selects Quill instead. In the roster, change **All agents** to **Stopped** to find Nova.
3. Open Nova’s profile, click **Resume agent**, then return the filter to **All agents**. Use **On team** to see just the current selection.

Atlas checks permissions, availability and ownership. It favors fewer confirmed faults, then higher trust, then fewer completed jobs. Every third run gives agents with fewer jobs priority over trust when fault counts tie. Names break remaining ties.

> **Stop all** cancels work in progress, including drafts awaiting review. Stopping an assigned agent can also cancel its pending work. **Resume all** makes agents available again. You will need to start a new assessment if the old one was cancelled.

Click **+ Create assessment** or open the **Create Assessment** tab.

## 2. Create Assessment

### Load the chapter

1. Click **Preview sample** if you want to read the original PDF in a new tab. Return to the app and click **Use sample chapter** to load it.
2. Check that the document selector shows **Luma Island field journal · 3 pp.** Click **Read extracted pages**, expand **Page 1** and find the sentence about the mesh screen. Close the window with **×**.
3. For your own example, use **Choose a textbook PDF** or drop a file into the upload area. Choose an English PDF with selectable text, up to 10 MB and 80 pages. Convert image-only scans to searchable text first.

### Use these settings for a first run

| Field | Enter or select | What it controls |
| --- | --- | --- |
| Grade | **8** | Target reading level, from grade 3 to 12. |
| Questions | **3** | Total number of questions, from 1 to 10. Set this first because it recalculates the difficulty counts. |
| Format | **Mixed** | Alternates multiple choice and short answer, starting with multiple choice. You can also choose one format for every item. |
| Easy / Medium / Hard | **1 / 1 / 1** | Set Easy and Hard. Medium automatically fills the remaining places. |
| Topic or instructions | **How the school collects rainwater** | Guides passage selection and drafting. Leave it blank for broader coverage. |

<details>
<summary>See the completed sample form</summary>

![The three-page chapter selected with grade 8, three mixed questions and one of each difficulty](docs/walkthrough/settings.png)

</details>

### Follow the work

Click **Generate assessment** once. TrustMesh returns you to **Agent Network**. Watch **Live activity** for the selection reasons, passages found, writing attempts and verification results. The highlighted agent changes as work moves through the team.

The writer and verifier use separate AI calls. The verifier may use the same model in a fresh conversation. TrustMesh checks that the cited words occur on the source page, that the proposed answer appears in the passage and that the second answer agrees. If a question fails, the team can try another draft.

When the status changes to **Review needed**, click **View assessment** above the map or open **Assessment Library** to find the draft. If you missed a step, **Replay** walks through the latest recorded decisions without generating more questions. **Watch demo** opens the scripted animation instead.

## 3. Assessment Library

To see what approval changes, first visit **Trust & Reputation** while the draft is waiting. Note the receipt count and the writer’s score. Then return to **Assessment Library**.

**Textbooks** lists your saved chapters. Click a title to reopen its extracted pages in **Create Assessment**. **Assessments** lists the latest 30 runs. Search for `Luma`, a run number such as `#1`, or a status such as `Verified`.

### Review the evidence and make a decision

1. Find the **Review needed** entry and click **View assessment**. Check the grade, question count and source title.
2. Expand **Answer & evidence** for each item. Compare the proposed answer, explanation, cited sentence and verifier’s independent response. Check which agents wrote and verified the item and how many drafts it took.
3. Open **Full source page** to see the highlighted quote in context. Check whether the source supports the entire explanation and whether more than one option could be correct.
4. Read Mentor’s study tip. Expand **Decision history** to trace the work behind the assessment.
5. Scroll to the bottom and choose **Approve & release** or **Decline draft**. Make the decision within 30 minutes of starting the run.

**Try this check on page 1.** The sample says, “A mesh screen keeps leaves away from the narrow drain.” If the question asks what keeps leaves out, *a mesh screen* is supported. If the explanation also claims that the screen removes bacteria, decline the draft. Two agents can agree on the answer while the explanation still goes beyond the text. Your generated questions will vary.

| Status | What to do next |
| --- | --- |
| **Generating…** | Follow **Live activity**. Wait for this run to finish before starting another. |
| **Review needed** | Review all items. No worker has earned credit for this draft yet. |
| **Verified** | Open **View assessment** to download the released files. |
| **Held** | Read **Details** and the latest decision. If there is too little evidence, try fewer questions or a longer chapter. If free models are busy, retry later. |
| **Declined** or **Stopped** | The run earns no credit. Return to **Create Assessment**, adjust the settings and start again. |

### Choose a download

After approval, open **View assessment** on the **Verified** entry. Choose **Student PDF** for the questions, **Answer key** for answers and explanations, **Evidence PDF** for citations and verification details, or **JSON** for the structured assessment and its work records. Keep the answer key and evidence report with the teacher.

Open **Trust & Reputation** and look for the run number you just approved.

## 4. Trust & Reputation

Use this tab to see why Atlas chose a worker and how approval changed its score.

1. In **Recent decisions**, change the filter from **All** to **Atlas**. Find the writer selection for your run and read how the candidates compared. Switch to **Teacher** to find your approval.
2. In **Worker reputation**, click the writer’s name. **Exam** is starting credit from a skills check. **Direct** is credit for verified jobs assigned by Atlas. **Peer** is credit backed by another agent’s work. **Faults** counts confirmed errors. Atlas coordinates the work and is excluded from the worker ranking.
3. In **Credit history**, look for four receipts with the same run number. A receipt records one completed assignment. The researcher, writer, verifier and coach each have one job, even when they produced three questions.
4. Expand **Recent OpenRouter requests** when available to see which models handled the writing and verification calls and how many tokens they reported.

For example, in a fresh classroom Nova can start with 10 exam points. If Nova writes an assessment and you approve it, that first direct job adds 10 points, bringing the score to 20. Direct credit tops out at 30. A confirmed fault halves the total score.

<details>
<summary>See an example before approval, with three matching answers and zero receipts</summary>

![The log shows a completed blind check and a teacher review request while the credit history remains empty](docs/walkthrough/review-pending.png)

</details>

Note the receipt count and open **Safety Lab**. After the tests, return here to confirm that the classroom’s scores stayed the same.

## 5. Safety Lab

Click **Run all checks** to run the three challenges, or **Run check** on an individual card. Each uses a separate temporary classroom. Read **Passed** as “the network responded as expected.” The score beside Echo belongs to that test alone.

| Challenge | What Echo tries | What to verify |
| --- | --- | --- |
| **Impersonation** | A document signed by Echo is attributed to Quill. | The identity check rejects it. There is no receipt or penalty. Echo and Quill both stay at **10**. |
| **Fake reviews** | 1,000 fictional supporters endorse Echo. | None earned direct credit to share. Their combined bonus is **0** and Echo stays at **10**. |
| **Bad work & recall** | After a successful peer job, Echo submits an incorrect answer key. | Echo falls from **20 to 10**. Sigma loses Echo’s 10-point endorsement and also falls from **20 to 10**. Nova finishes the replacement job. |

Open **Two-quiz timeline** under **Bad work & recall**. Follow the first job that earned Sigma a bonus, then the wrong key and reassignment. This is **Trust Recall**. Sigma loses the bonus because its sponsor’s work is no longer trusted. Sigma did not submit the wrong answer.

The last check uses a question with a known answer so the system can prove a fault. On an ordinary textbook question, disagreement prompts a retry or a hold without a penalty.

<details>
<summary>See the three completed Safety Lab checks</summary>

![Three passing checks with Echo’s scores, Nova’s reassignment and the timeline control](docs/walkthrough/safety-lab.png)

</details>

## Manual setup

The [hosted classroom](https://trustmesh-rafat004.onrender.com/) already has a model provider configured. To run your own copy, install Git and Python 3.11 or 3.12, then clone the repository.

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
```

If PowerShell blocks activation, skip that line and use `.\.venv\Scripts\python.exe` in place of `python` for the remaining commands.

### macOS or Linux

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pytest -q
```

### Start the local classroom

The automated tests and Safety Lab work without a model or API key. For textbook generation, choose one option before starting the server.

- For **OpenRouter**, set `OPENROUTER_API_KEY` in a private `.env` file beside `run.py`. The app uses free models only. Keep the key out of Git.
- For **Ollama**, install and start Ollama, then run `ollama pull qwen3:4b`. Set `AI_PROVIDER=ollama` in `.env` to select it explicitly.

Run `python run.py serve` and open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Local mode opens directly on **Agent Network** without signing in. Follow [step 1](#1-agent-network) above. Press Ctrl+C to stop the server. Restart it after changing `.env`.

### Run each attack from the terminal

Run these from the project directory using the same Python environment. The web server can stay closed.

| Test | Command |
| --- | --- |
| Impersonation | `python run.py check impersonation` |
| Fake reviews | `python run.py check fake-reviews` |
| Bad work and recall | `python run.py check bad-work` |
| All three | `python run.py check all` |

Each result includes what was tried, the response, the scores before and after, and a `passed` flag. Compare the output with the [Safety Lab results](#5-safety-lab).

## Walkthrough and deployment

[Watch the animated walkthrough](https://trustmesh-rafat004.onrender.com/demo) without signing in. Click an agent to inspect its role, choose **Make a prediction** when prompted, or turn on **Voice** for optional English narration. Jump to [Impersonation](https://trustmesh-rafat004.onrender.com/demo?t=60), [Fake reviews](https://trustmesh-rafat004.onrender.com/demo?t=85) or [Bad work](https://trustmesh-rafat004.onrender.com/demo?t=105).

For an offline copy, run `python build_demo.py` and open `output/TrustMesh-Demo.html`. The animation uses TrustMesh artwork and motion design guidance from [Bang Motion](https://github.com/bangtutorial/bang-motion).

To host your own classroom, follow the [Render and Supabase setup guide](DEPLOY.md).
