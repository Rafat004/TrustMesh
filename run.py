import argparse
import json
import sys

from TrustMesh.cases import CASES, run_case

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="TrustMesh local classroom")
    parser.add_argument(
        "action", choices=["serve", "check"], default="serve", nargs="?"
    )
    parser.add_argument("case", choices=CASES + ["all"], default="all", nargs="?")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()
    if args.action == "check":
        reports = [run_case(c) for c in (CASES if args.case == "all" else [args.case])]
        print(json.dumps(reports, indent=2))
        sys.exit(0 if all(r["passed"] for r in reports) else 1)
    import os

    import uvicorn
    from dotenv import load_dotenv

    from TrustMesh.app import create_app

    load_dotenv(interpolate=False)
    hosted = os.getenv("RECEIPTS_DEPLOY") == "render" or os.getenv("RENDER") == "true"
    if (
        hosted
        and os.getenv("RENDER_EXTERNAL_HOSTNAME") == "receipts-rafat004.onrender.com"
    ):
        from TrustMesh.redirect import app

        uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "10000")))
        sys.exit(0)
    remote = (
        hosted
        or os.getenv(
            "AI_PROVIDER", "openrouter" if os.getenv("OPENROUTER_API_KEY") else "ollama"
        )
        == "openrouter"
    )
    if remote and not os.getenv("OPENROUTER_API_KEY"):
        parser.error("Configure OPENROUTER_API_KEY in the server environment.")
    teachers = None
    host = None
    if hosted:
        from TrustMesh.cloud import Teachers

        host = os.environ["RENDER_EXTERNAL_HOSTNAME"]
        teachers = Teachers.configured()
    uvicorn.run(
        create_app(teachers=teachers, remote=remote, host=host),
        host="0.0.0.0" if hosted else "127.0.0.1",
        port=int(os.getenv("PORT", "10000")) if hosted else args.port,
    )
