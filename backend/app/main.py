from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import os
import hashlib
import shutil
from datetime import datetime

# Existing Database Imports
import models
from database import engine, SessionLocal
from routers import cases, evidence

# NEW: Forensic Logic Modules (Ensure these .py files exist in the same folder)
from triage import run_automated_triage
from acquisition import capture_volatile_metadata
from reports import generate_pdf_report

# Create Database Tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="DFIR Toolkit API - Final Prototype")

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# CORS Policy
origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Standard Routers
app.include_router(cases.router, prefix="/cases", tags=["cases"])
app.include_router(evidence.router, prefix="/evidence", tags=["evidence"])

# --- HELPER: AUDIT LOGGING (CHAIN OF CUSTODY) ---
def log_forensic_action(db: Session, action: str, details: str, evidence_id: int = None):
    """
    Creates an irrevocable audit entry for every forensic action.
    Solves the 'manual workflow' and 'human error' issues.
    """
    new_log = models.ChainOfCustody(
        evidence_id=evidence_id,
        action=action,
        custodian="Lead Investigator",
        notes=details,
        timestamp=datetime.utcnow()
    )
    db.add(new_log)
    db.commit()

# --- REFINED: UPLOAD, HASH & TRIAGE ---
@app.post("/evidence/upload-and-triage", tags=["forensics"])
async def upload_and_triage(file: UploadFile = File(...), db: Session = Depends(get_db)):
    file_location = os.path.join(upload_dir, file.filename)
    
    # 1. Secure Acquisition
    with open(file_location, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # 2. Integrity Verification (SHA-256)
    sha256_hash = hashlib.sha256()
    with open(file_location, "rb") as f:
        for byte_block in iter(lambda: f.read(4096), b""):
            sha256_hash.update(byte_block)
    file_hash = sha256_hash.hexdigest()
    
    # 3. Automated Triage (Imported Logic)
    # Automatically flags suspicious artifacts to save manual labor.
    file_metadata = {"extension": os.path.splitext(file.filename)[1], "size": os.path.getsize(file_location)}
    flags = run_automated_triage(file_metadata)
    
    # 4. Log the Acquisition Action
    log_forensic_action(db, "EVIDENCE_ACQUISITION", f"File: {file.filename} | Hash: {file_hash}", evidence_id=None)

    return {
        "filename": file.filename,
        "sha256_hash": file_hash,
        "triage_flags": flags,
        "status": "Flagged" if flags else "Clean"
    }

# --- NEW: VOLATILE DATA CAPTURE ---
@app.get("/cases/{case_id}/capture-memory", tags=["forensics"])
def get_volatile_capture(case_id: int, db: Session = Depends(get_db)):
    """
    Simulates memory acquisition with low forensic footprint.
    """
    capture_data = capture_volatile_metadata()
    log_forensic_action(db, "VOLATILE_CAPTURE", f"System RAM and Process list captured for Case {case_id}")
    return capture_data

# --- NEW: AUTOMATED PDF REPORTING ---
@app.get("/cases/{case_id}/generate-report", tags=["forensics"])
def get_case_report(case_id: int, db: Session = Depends(get_db)):
    """
    Assembles hashes and audit logs into a PDF to ensure legal defensibility.
    """
    case_obj = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case_obj:
        raise HTTPException(status_code=404, detail="Case not found")

    evidence_list = db.query(models.Evidence).filter(models.Evidence.case_id == case_id).all()
    
    # Generate PDF using imported module
    report_path = generate_pdf_report(
        {"id": case_obj.id, "title": case_obj.title, "description": case_obj.description},
        [{"name": e.filename, "hash": e.sha256_hash} for e in evidence_list]
    )

    log_forensic_action(db, "REPORT_GENERATED", f"Official Forensic PDF generated for Case {case_id}")
    
    return FileResponse(path=report_path, filename=f"Case_{case_id}_Report.pdf", media_type='application/pdf')

# --- SYSTEM SETUP ---
current_dir = os.path.dirname(os.path.abspath(__file__))
upload_dir = os.path.join(current_dir, "uploads")
if not os.path.exists(upload_dir):
    os.makedirs(upload_dir)

app.mount("/files", StaticFiles(directory=upload_dir), name="files")

@app.get("/")
def root():
    return {"status": "DFIR Toolkit API v1.0 Operational", "integrity_check": "SHA-256 Active"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8001, reload=True)