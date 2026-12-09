"""Encryption for AI provider credentials and other secrets.

Uses AES-256-GCM with a persistent encryption key stored in the
CREDENTIAL_ENCRYPTION_KEY environment variable. The key must be stable
across restarts — never derive it from a per-process random value.
"""

import os
import base64
import logging
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

logger = logging.getLogger(__name__)

_ENCRYPTION_KEY: bytes | None = None


def _get_encryption_key() -> bytes:
    """Return the 32-byte encryption key, loading from env on first call."""
    global _ENCRYPTION_KEY
    if _ENCRYPTION_KEY is not None:
        return _ENCRYPTION_KEY

    key_hex = os.getenv("CREDENTIAL_ENCRYPTION_KEY")
    if not key_hex:
        raise RuntimeError(
            "CREDENTIAL_ENCRYPTION_KEY environment variable is required "
            "for encrypting AI provider credentials"
        )

    try:
        _ENCRYPTION_KEY = bytes.fromhex(key_hex)
    except ValueError as e:
        raise RuntimeError(
            "CREDENTIAL_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)"
        ) from e

    if len(_ENCRYPTION_KEY) != 32:
        raise RuntimeError(
            f"CREDENTIAL_ENCRYPTION_KEY must be 32 bytes, got {len(_ENCRYPTION_KEY)}"
        )

    return _ENCRYPTION_KEY


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a secret string and return a base64-encoded ciphertext.

    Format: base64(nonce(12 bytes) + ciphertext + tag(16 bytes))
    """
    if not plaintext:
        return plaintext

    key = _get_encryption_key()
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)
    return base64.b64encode(nonce + ciphertext).decode("ascii")


def decrypt_secret(ciphertext_b64: str) -> str:
    """Decrypt a base64-encoded ciphertext produced by encrypt_secret."""
    if not ciphertext_b64:
        return ciphertext_b64

    key = _get_encryption_key()
    aesgcm = AESGCM(key)
    data = base64.b64decode(ciphertext_b64)
    nonce = data[:12]
    ciphertext = data[12:]
    plaintext = aesgcm.decrypt(nonce, ciphertext, None)
    return plaintext.decode("utf-8")


def is_encryption_configured() -> bool:
    """Check if CREDENTIAL_ENCRYPTION_KEY is set."""
    return bool(os.getenv("CREDENTIAL_ENCRYPTION_KEY"))