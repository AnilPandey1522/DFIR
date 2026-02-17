import sys
import os
import io
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List

# PDF Generation Imports
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib import colors

# Fix path to find models/schemas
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

# 1. Create a Case
@router.post("/", response_model=schemas.CaseResponse)
def create_case(case: schemas.CaseCreate, db: Session = Depends(get_db)):
    new_case = models.Case(
        title=case.title,
        description=case.description,
        status="active" # Default status
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    return new_case

# 2. Get All Cases
@router.get("/", response_model=List[schemas.CaseResponse])
def read_cases(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    cases = db.query(models.Case).offset(skip).limit(limit).all()
    return cases

# 3. Get Single Case Details
@router.get("/{case_id}", response_model=schemas.CaseResponse)
def read_case(case_id: int, db: Session = Depends(get_db)):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if case is None:
        raise HTTPException(status_code=404, detail="Case not found")
    return case

# --- NEW: UPDATE CASE (FOR STATUS TOGGLE) ---
@router.put("/{case_id}", response_model=schemas.CaseResponse)
def update_case(case_id: int, case_update: schemas.CaseCreate, db: Session = Depends(get_db)):
    db_case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    db_case.title = case_update.title
    db_case.description = case_update.description
    
    # Update status if provided in the request
    if hasattr(case_update, 'status'):
        db_case.status = case_update.status
        
    db.commit()
    db.refresh(db_case)
    return db_case

# --- NEW: DELETE CASE ---
@router.delete("/{case_id}")
def delete_case(case_id: int, db: Session = Depends(get_db)):
    db_case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not db_case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    db.delete(db_case)
    db.commit()
    return {"message": "Case and associated evidence purged"}

# 4. Add a Note to a Case
@router.post("/{case_id}/notes", response_model=schemas.Note)
def create_note(case_id: int, note: schemas.NoteCreate, db: Session = Depends(get_db)):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    new_note = models.Note(
        case_id=case_id,
        content=note.content,
        author=note.author
    )
    db.add(new_note)
    db.commit()
    db.refresh(new_note)
    return new_note

# 5. GENERATE CASE REPORT (PDF)
@router.get("/{case_id}/report")
def generate_report(case_id: int, db: Session = Depends(get_db)):
    case = db.query(models.Case).filter(models.Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter

    # --- Header Section ---
    c.setFont("Helvetica-Bold", 22)
    c.setFillColor(colors.HexColor("#1a202c"))
    c.drawString(50, height - 50, "FORENSIC EXAMINATION REPORT")
    
    c.setFont("Helvetica", 10)
    c.setFillColor(colors.grey)
    c.drawString(50, height - 70, f"Case ID: {case.id.toString().padStart(4, '0')} | Generated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC")
    c.line(50, height - 75, width - 50, height - 75)

    # --- Case Summary ---
    c.setFillColor(colors.black)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, height - 100, "1. CASE ADMINISTRATION")
    c.setFont("Helvetica", 11)
    c.drawString(60, height - 120, f"Title: {case.title}")
    c.drawString(60, height - 135, f"Objective: {case.description}")
    c.drawString(60, height - 150, f"Current Status: {case.status.upper()}")

    # --- Evidence Inventory ---
    y = height - 190
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "2. EVIDENCE INVENTORY & INTEGRITY")
    y -= 25
    
    c.setFont("Helvetica-Bold", 8)
    c.drawString(50, y, "Filename")
    c.drawString(180, y, "MD5 Digital Signature")
    c.drawString(480, y, "Acquisition Date")
    y -= 5
    c.line(50, y, width - 50, y)
    y -= 15

    c.setFont("Helvetica", 7)
    for ev in case.evidence:
        if y < 100: 
            c.showPage()
            y = height - 50
        
        c.drawString(50, y, ev.file_name[:30])
        c.drawString(180, y, ev.md5_hash if ev.md5_hash else "NO HASH GENERATED")
        c.drawString(480, y, ev.upload_time.strftime('%Y-%m-%d %H:%M'))
        y -= 15

    # --- Chain of Custody (NEW) ---
    y -= 20
    if y < 150:
        c.showPage()
        y = height - 50
    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, y, "3. CHAIN OF CUSTODY LOG")
    y -= 20
    
    for ev in case.evidence:
        # Check if evidence has logs
        logs = db.query(models.ChainOfCustody).filter(models.ChainOfCustody.evidence_id == ev.id).all()
        for log in logs:
            if y < 80:
                c.showPage()
                y = height - 50
            c.setFont("Helvetica-Oblique", 8)
            c.drawString(60, y, f"[{log.timestamp.strftime('%Y-%m-%d')}] {log.action} by {log.custodian}")
            y -= 12

    c.save()
    buffer.seek(0)

    return StreamingResponse(
        buffer, 
        media_type="application/pdf", 
        headers={"Content-Disposition": f"attachment; filename=Forensic_Report_Case_{case_id}.pdf"}
    )