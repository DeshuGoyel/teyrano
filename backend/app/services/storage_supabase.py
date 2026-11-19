"""Supabase Storage Private Bucket Adapter.

Provides S3-compatible private object storage for property evidence, title deeds,
and verification documents using Supabase Storage.
Features:
- Configurable via SUPABASE_S3_ENDPOINT, SUPABASE_BUCKET, SUPABASE_ACCESS_KEY, SUPABASE_SECRET_KEY.
- Private bucket access with presigned download URLs.
- Mockable fallback mode for offline local development and automated pytest test suites.
"""
import os
import io
import logging
from typing import Optional, Dict

logger = logging.getLogger(__name__)


class SupabaseStorageAdapter:
    """Private object storage adapter for Supabase / S3-compatible buckets."""

    def __init__(
        self,
        endpoint_url: Optional[str] = None,
        bucket_name: Optional[str] = None,
        access_key: Optional[str] = None,
        secret_key: Optional[str] = None,
        mock_mode: Optional[bool] = None,
    ):
        self.endpoint_url = endpoint_url or os.getenv("SUPABASE_S3_ENDPOINT", "")
        self.bucket_name = bucket_name or os.getenv("SUPABASE_STORAGE_BUCKET", "teyrano-vault")
        self.access_key = access_key or os.getenv("SUPABASE_ACCESS_KEY_ID", "")
        self.secret_key = secret_key or os.getenv("SUPABASE_SECRET_ACCESS_KEY", "")

        # Auto-enable mock mode if credentials are unset or explicitly requested
        if mock_mode is not None:
            self.mock_mode = mock_mode
        else:
            self.mock_mode = not bool(self.endpoint_url and self.access_key and self.secret_key)

        self._mock_store: Dict[str, bytes] = {}

    def upload_file(self, file_bytes: bytes, destination_path: str, content_type: str = "application/octet-stream") -> str:
        """Upload a file to the private bucket and return its storage key."""
        clean_path = destination_path.lstrip("/")

        if self.mock_mode:
            self._mock_store[clean_path] = file_bytes
            logger.info("[SupabaseStorage:Mock] Uploaded %d bytes to %s/%s", len(file_bytes), self.bucket_name, clean_path)
            return f"supabase://{self.bucket_name}/{clean_path}"

        try:
            import boto3
            from botocore.config import Config

            s3 = boto3.client(
                "s3",
                endpoint_url=self.endpoint_url,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                config=Config(signature_version="s3v4"),
            )
            s3.put_object(
                Bucket=self.bucket_name,
                Key=clean_path,
                Body=file_bytes,
                ContentType=content_type,
            )
            return f"supabase://{self.bucket_name}/{clean_path}"
        except Exception as e:
            logger.error("Failed to upload to Supabase storage: %s", e)
            raise RuntimeError(f"Supabase storage upload error: {e}") from e

    def download_file(self, destination_path: str) -> Optional[bytes]:
        """Download file bytes from storage."""
        clean_path = destination_path.replace(f"supabase://{self.bucket_name}/", "").lstrip("/")

        if self.mock_mode:
            return self._mock_store.get(clean_path)

        try:
            import boto3
            from botocore.config import Config

            s3 = boto3.client(
                "s3",
                endpoint_url=self.endpoint_url,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                config=Config(signature_version="s3v4"),
            )
            response = s3.get_object(Bucket=self.bucket_name, Key=clean_path)
            return response["Body"].read()
        except Exception as e:
            logger.error("Failed to download from Supabase storage: %s", e)
            return None

    def get_presigned_url(self, destination_path: str, expires_in_seconds: int = 3600) -> str:
        """Generate a time-limited presigned download URL."""
        clean_path = destination_path.replace(f"supabase://{self.bucket_name}/", "").lstrip("/")

        if self.mock_mode:
            return f"https://mock-supabase.local/{self.bucket_name}/{clean_path}?expires={expires_in_seconds}"

        try:
            import boto3
            from botocore.config import Config

            s3 = boto3.client(
                "s3",
                endpoint_url=self.endpoint_url,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                config=Config(signature_version="s3v4"),
            )
            return s3.generate_presigned_url(
                "get_object",
                Params={"Bucket": self.bucket_name, "Key": clean_path},
                ExpiresIn=expires_in_seconds,
            )
        except Exception as e:
            logger.error("Failed to generate presigned URL: %s", e)
            raise RuntimeError(f"Presigned URL generation error: {e}") from e

    def delete_file(self, destination_path: str) -> bool:
        """Remove file from storage."""
        clean_path = destination_path.replace(f"supabase://{self.bucket_name}/", "").lstrip("/")

        if self.mock_mode:
            if clean_path in self._mock_store:
                del self._mock_store[clean_path]
                return True
            return False

        try:
            import boto3
            s3 = boto3.client(
                "s3",
                endpoint_url=self.endpoint_url,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
            )
            s3.delete_object(Bucket=self.bucket_name, Key=clean_path)
            return True
        except Exception as e:
            logger.warning("Failed to delete from Supabase storage: %s", e)
            return False


# Singleton default instance
default_supabase_storage = SupabaseStorageAdapter()
