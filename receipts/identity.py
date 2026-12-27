"""Local agent cards and signed job envelopes."""

import hashlib
import json
import secrets
import time

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)

# The operator provisions this roster. Agents cannot grant themselves permissions.
ROSTER = {
    "Atlas": ("School", "Planner", ["plan", "hire", "assemble"]),
    "Quill": ("Studio", "Writer", ["write", "hire"]),
    "Nova": ("Press", "Writer", ["write", "hire"]),
    "Euler": ("Lab", "Solver", ["solve", "review"]),
    "Sigma": ("Academy", "Solver", ["solve", "review", "verify"]),
    "Scholar": ("Archive", "Researcher", ["extract"]),
    "Sentinel": ("Observatory", "Verifier", ["verify"]),
    "Mentor": ("Atelier", "Coach", ["coach"]),
}


def encode(data):
    return json.dumps(
        data, sort_keys=True, allow_nan=False, separators=(",", ":")
    ).encode()


def provision(root, roster=ROSTER, material=None):
    keys, cards = {}, {}
    for name, (owner, role, permissions) in roster.items():
        if material is not None:
            from cryptography.hazmat.primitives import hashes
            from cryptography.hazmat.primitives.kdf.hkdf import HKDF

            seed = HKDF(
                algorithm=hashes.SHA256(), length=32, salt=None, info=name.encode()
            ).derive(material)
            key = Ed25519PrivateKey.from_private_bytes(seed)
        else:
            path = root / (name + ".key")
            if not path.exists():
                with path.open("xb") as file:
                    file.write(Ed25519PrivateKey.generate().private_bytes_raw())
            key = Ed25519PrivateKey.from_private_bytes(path.read_bytes())
        pub = key.public_key().public_bytes_raw()
        card = {
            "id": hashlib.sha256(pub).hexdigest(),
            "name": name,
            "owner": owner,
            "role": role,
            "permissions": permissions,
            "public": pub.hex(),
            "skill": {
                "Writer": "Maths and textbook questions",
                "Planner": "Team selection",
                "Researcher": "Source retrieval",
                "Verifier": "Blind reading",
                "Coach": "Revision guidance",
            }.get(role, "Maths and reading" if name == "Sigma" else "Linear equations"),
        }
        keys[name], cards[name] = key, card
    return keys, cards


def sign(key, card, action, contract, payload):
    msg = {
        "agent": card["id"],
        "action": action,
        "contract": contract,
        "payload": payload,
        "nonce": secrets.token_hex(16),
        "ts": time.time(),
    }
    return msg, key.sign(encode(msg)).hex()


def verify(card, msg, signature, action, contract):
    try:
        key = Ed25519PublicKey.from_public_bytes(bytes.fromhex(card["public"]))
        key.verify(bytes.fromhex(signature), encode(msg))
        if msg["agent"] != card["id"]:
            return "Identity mismatch"
        if (
            msg["action"] != action
            or action not in card["permissions"]
            or msg["contract"] != contract
        ):
            return "Action outside contract"
        if (
            abs(time.time() - msg["ts"]) > 60
            or not isinstance(msg["nonce"], str)
            or not msg["nonce"]
        ):
            return "Invalid timestamp or nonce"
    except (InvalidSignature, KeyError, TypeError, ValueError, OverflowError):
        return "Unverified message"
    return None


def discover(cards, buyer, action, ordinal, exclude=()):
    choices, reasons = [], {}
    rotate = ordinal % 3 == 0
    for name, card in cards.items():
        if action not in card["permissions"]:
            reasons[name] = "Different role"
        elif card["owner"] == cards[buyer]["owner"]:
            reasons[name] = "Same owner"
        elif card["stopped"] or name in exclude:
            reasons[name] = "Unavailable for this contract"
        else:
            priority = (
                (card["jobs"], -card["score"])
                if rotate
                else (-card["score"], card["jobs"])
            )
            choices.append((card["faults"], *priority, name))
            reasons[name] = (
                f"{card['score']:g} points, {card['jobs']} jobs, {card['faults']} faults"
            )
    if not choices:
        raise ValueError("No eligible agent for " + action)
    chosen = min(choices)[-1]
    rule = "fewest jobs, then trust" if rotate else "highest trust, then fewest jobs"
    return chosen, {
        "rule": "Fewest faults, " + rule + ", then name",
        "candidates": reasons,
    }
