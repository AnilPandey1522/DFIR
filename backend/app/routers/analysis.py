import hashlib
import os
from datetime import datetime

def calculate_hashes(file_path):
    """Generates MD5 and SHA256 hashes for forensic integrity."""
    md5_hash = hashlib.md5()
    sha256_hash = hashlib.sha256()
    
    try:
        with open(file_path, "rb") as f:
            # Read in 4KB chunks to handle large forensic images efficiently
            for byte_block in iter(lambda: f.read(4096), b""):
                md5_hash.update(byte_block)
                sha256_hash.update(byte_block)
        
        return {
            "md5": md5_hash.hexdigest(),
            "sha256": sha256_hash.hexdigest()
        }
    except Exception as e:
        print(f"Forensic Hashing Error: {e}")
        return {"md5": None, "sha256": None}

def get_file_metadata(file_path):
    """
    Extracts basic OS-level metadata.
    Returns size in bytes and formatted timestamps.
    """
    try:
        stat_info = os.stat(file_path)
        return {
            "size_bytes": stat_info.st_size,
            "created": datetime.fromtimestamp(stat_info.st_ctime),
            "modified": datetime.fromtimestamp(stat_info.st_mtime)
        }
    except Exception as e:
        print(f"Metadata Extraction Error: {e}")
        return None