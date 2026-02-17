import hashlib

def calculate_hashes(file_path: str):
    """
    Reads a file in chunks and calculates MD5 and SHA256 hashes.
    """
    sha256_hash = hashlib.sha256()
    md5_hash = hashlib.md5()

    with open(file_path, "rb") as f:
        # Read file in 4KB chunks to avoid crashing RAM with large files
        for byte_block in iter(lambda: f.read(4096), b""):
            sha256_hash.update(byte_block)
            md5_hash.update(byte_block)

    return {
        "md5": md5_hash.hexdigest(),
        "sha256": sha256_hash.hexdigest()
    }