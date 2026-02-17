import sys
import os
import shutil
import hashlib
import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from PIL import Image, UnidentifiedImageError
from PIL.ExifTags import TAGS

current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
sys.path.append(parent_dir)

import models
import schemas
import database

router = APIRouter()

def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

def calculate_hashes(file_path):
    sha256 = hashlib.sha256()
    md5 = hashlib.md5()
    try:
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256.update(byte_block)
                md5.update(byte_block)
        return md5.hexdigest(), sha256.hexdigest()
    except FileNotFoundError:
        return None, None

def extract_metadata(file_path, file_type):
    meta_dict = {}
    try:
        stats = os.stat(file_path)
        meta_dict["OS_Creation_Time"] = datetime.fromtimestamp(stats.st_ctime).strftime('%Y-%m-%d %H:%M:%S')
        meta_dict["OS_Size_Bytes"] = stats.st_size
    except Exception:
        pass

    if "image" in file_type:
        try:
            image = Image.open(file_path)
            meta_dict["Resolution"] = f"{image.width}x{image.height}"
            meta_dict["Format"] = image.format
            exif_data = image._getexif()
            if exif_data:
                for tag, value in exif_data.items():
                    tag_name = TAGS.get(tag, tag)
                    if isinstance(value, (str, int, float)):
                         meta_dict[tag_name] = value
        except Exception as e:
            meta_dict["Error"] = f"PIL Error: {str(e)}"

    return json.dumps(meta_dict, indent=2, default=str)

# --- IMPROVED UPLOAD ROUTE ---
@router.post("/{case_id}/upload", response_model=schemas.Evidence)
async def upload_evidence(case_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    upload_dir = os.path.join(parent_dir, "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    
    # Use a safe prefix to avoid filename collisions and special character 404s
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    stored_filename = f"{timestamp}_{file.filename.replace(' ', '_')}"
    file_path = os.path.join(upload_dir, stored_filename)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    md5_val, sha256_val = calculate_hashes(file_path)
    file_size = os.path.getsize(file_path)
    extracted_meta = extract_metadata(file_path, file.content_type or "unknown")

    # 1. Save Evidence (storing the stored_filename to avoid 404s)
    new_evidence = models.Evidence(
        case_id=case_id,
        file_name=stored_filename, # This ensures the frontend finds the right file
        file_type=file.content_type or "unknown",
        file_size=file_size,
        md5_hash=md5_val,
        sha256_hash=sha256_val,
        metadata_content=extracted_meta,
        upload_time=datetime.utcnow()
    )
    db.add(new_evidence)
    db.commit()
    db.refresh(new_evidence)

    # 2. CREATE INITIAL LOG
    # We use dynamic strings so the CoC Log is immediately informative
    initial_log = models.ChainOfCustody(
        evidence_id=new_evidence.id,
        action="Initial Evidence Acquisition",
        custodian="Lead Investigator",
        timestamp=datetime.utcnow(),
        notes=f"File '{file.filename}' successfully ingested. MD5: {md5_val}"
    )
    db.add(initial_log)
    db.commit()
    
    return new_evidence

# --- IMPROVED VERIFY ROUTE ---
@router.post("/{evidence_id}/verify")
def verify_evidence(evidence_id: int, db: Session = Depends(get_db)):
    evidence = db.query(models.Evidence).filter(models.Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    upload_dir = os.path.join(parent_dir, "uploads")
    file_path = os.path.join(upload_dir, evidence.file_name)
    
    if not os.path.exists(file_path):
        return {"status": "error", "message": "Physical file missing from storage directory"}

    current_md5, current_sha256 = calculate_hashes(file_path)
    is_match = (current_md5 == evidence.md5_hash and current_sha256 == evidence.sha256_hash)

    # CREATE VERIFICATION LOG
    verification_log = models.ChainOfCustody(
        evidence_id=evidence_id,
        action="Integrity Verification",
        custodian="System Forensic Auditor",
        timestamp=datetime.utcnow(),
        notes=f"Verification {'SUCCESSFUL' if is_match else 'FAILED! HASH MISMATCH DETECTED'}"
    )
    db.add(verification_log)
    db.commit()

    if is_match:
        return {"status": "match", "message": "Integrity confirmed: File matches original forensic hash."}
    else:
        return {"status": "mismatch", "message": "CRITICAL: Hash mismatch! File may have been tampered with."}

@router.delete("/{evidence_id}")
def delete_evidence(evidence_id: int, db: Session = Depends(get_db)):
    evidence = db.query(models.Evidence).filter(models.Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    # Delete physical file
    file_path = os.path.join(parent_dir, "uploads", evidence.file_name)
    if os.path.exists(file_path):
        try: os.remove(file_path)
        except Exception as e: print(f"Delete Error: {e}")

    # Delete from DB (CoC logs will delete if cascade is on, otherwise delete them manually first)
    db.query(models.ChainOfCustody).filter(models.ChainOfCustody.evidence_id == evidence_id).delete()
    db.delete(evidence)
    db.commit()
    
    return {"message": "Evidence and associated history purged successfully"}