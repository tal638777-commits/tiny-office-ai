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


class CredentialEncryption:
    """Handles encryption and decryption of AI provider credentials.

    Uses AES-256-GCM with a persistent encryption key stored in the
    CREDENTIAL_ENCRYPTION_KEY environment variable.
    """

    def __init__(self) -> None:
        self._key: bytes | None = None

    def _get_encryption_key(self) -> bytes:
        """Return the 32-byte encryption key, loading from env on first call."""
        if self._key is not None:
            return self._key

        key_hex = os.getenv("CREDENTIAL_ENCRYPTION_KEY")
        if not key_hex:
            raise RuntimeError(
                "CREDENTIAL_ENCRYPTION_KEY environment variable is required "
                "for encrypting AI provider credentials"
            )

        try:
            self._key = bytes.fromhex(key_hex)
        except ValueError as e:
            raise RuntimeError(
                "CREDENTIAL_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)"
            ) from e

        if len(self._key) != 32:
            raise RuntimeError(
                f"CREDENTIAL_ENCRYPTION_KEY must be 32 bytes, got {len(self._key)}"
            )

        return self._key

    def encrypt_secret(self, plaintext: str) -> str:
        """Encrypt a secret string and return a base64-encoded ciphertext.

        Format: base64(nonce(12 bytes) + ciphertext + tag(16 bytes))
        """
        if not plaintext:
            return plaintext

        key = self._get_encryption_key()
        aesgcm = AESGCM(key)
        nonce = os.urandom(12)
        ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)
        return base64.b64encode(nonce + ciphertext).decode("ascii")

    def decrypt_secret(self, ciphertext_b64: str) -> str:
        """Decrypt a base64-encoded ciphertext produced by encrypt_secret."""
        if not ciphertext_b64:
            return ciphertext_b64

        key = self._get_encryption_key()
        aesgcm = AESGCM(key)
        data = base64.b64decode(ciphertext_b64)
        nonce = data[:12]
        ciphertext = data[12:]
        plaintext = aesgcm.decrypt(nonce, ciphertext, None)
        return plaintext.decode("utf-8")

    def is_encryption_configured(self) -> bool:
        """Check if CREDENTIAL_ENCRYPTION_KEY is set."""
        return bool(os.getenv("CREDENTIAL_ENCRYPTION_KEY"))


# Module-level singleton instance for backward compatibility
_encryption = CredentialEncryption()


def encrypt_secret(plaintext: str) -> str:
    """Encrypt a secret string using the module-level encryption instance."""
    return _encryption.encrypt_secret(plaintext)


def decrypt_secret(ciphertext_b64: str) -> str:
    """Decrypt a base64-encoded ciphertext using the module-level encryption instance."""
    return _encryption.decrypt_secret(ciphertext_b64)


def is_encryption_configured() -> bool:
    """Check if CREDENTIAL_ENCRYPTION_KEY is set using the module-level instance."""
    return _encryption.is_encryption_configured()