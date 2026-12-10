"""Supabase client for durable cloud data storage.

Provides a lazy-initialized Supabase client for PostgreSQL data and Storage.
If Supabase environment variables are not configured, the application falls
back to local JSON storage (development mode).
"""

import os
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class SupabaseClient:
    """Manages Supabase client initialization and access.

    The client is created lazily on first call. Requires:
    - SUPABASE_URL
    - SUPABASE_SERVICE_ROLE_KEY (server-side only, never exposed to frontend)
    """

    def __init__(self) -> None:
        self._client: Optional[object] = None

    def get_client(self) -> Optional[object]:
        """Return a Supabase client if configured, otherwise None."""
        if self._client is not None:
            return self._client

        supabase_url = os.getenv("SUPABASE_URL")
        supabase_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

        if not supabase_url or not supabase_key:
            logger.info(
                "Supabase not configured (SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing). "
                "Falling back to local JSON storage."
            )
            self._client = None
            return None

        try:
            from supabase import create_client, Client

            self._client = create_client(supabase_url, supabase_key)
            logger.info("Supabase client initialized successfully")
            return self._client
        except ImportError:
            logger.warning("supabase package not installed. Falling back to local JSON storage.")
            self._client = None
            return None
        except Exception as e:
            logger.error(f"Failed to initialize Supabase client: {e}")
            self._client = None
            return None

    def is_configured(self) -> bool:
        """Check if Supabase environment variables are set."""
        return bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_ROLE_KEY"))

    def get_anon_key(self) -> Optional[str]:
        """Return the Supabase anon key for frontend use (if configured).

        The anon key is safe to expose to the browser; the service role key is not.
        """
        return os.getenv("SUPABASE_ANON_KEY")


# Module-level singleton instance for backward compatibility
_supabase_client = SupabaseClient()


def get_supabase_client() -> Optional[object]:
    """Return a Supabase client if configured, otherwise None."""
    return _supabase_client.get_client()


def is_supabase_configured() -> bool:
    """Check if Supabase environment variables are set."""
    return _supabase_client.is_configured()


def get_supabase_anon_key() -> Optional[str]:
    """Return the Supabase anon key for frontend use (if configured)."""
    return _supabase_client.get_anon_key()