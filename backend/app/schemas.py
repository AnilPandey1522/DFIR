from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# --- NOTE SCHEMAS ---
class NoteBase(BaseModel):
    content: str
    author: str

class NoteCreate(NoteBase):
    pass

class Note(NoteBase):
    id: int
    case_id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- CHAIN OF CUSTODY SCHEMAS ---
class ChainOfCustodyBase(BaseModel):
    action: str
    custodian: str
    notes: Optional[str] = None

class ChainOfCustody(ChainOfCustodyBase):
    id: int
    evidence_id: int
    timestamp: datetime

    class Config:
        from_attributes = True

# --- EVIDENCE SCHEMAS ---
class EvidenceBase(BaseModel):
    file_name: str
    file_type: str
    file_size: int
    md5_hash: str
    sha256_hash: str
    metadata_content: Optional[str] = None

class Evidence(EvidenceBase):
    id: int
    case_id: int
    upload_time: datetime
    # This allows us to see the logs when looking at evidence
    chain_of_custody: List[ChainOfCustody] = []

    class Config:
        from_attributes = True

# --- CASE SCHEMAS ---
class CaseBase(BaseModel):
    title: str
    description: str
    # Added status here so it can be sent from the frontend
    status: Optional[str] = "active" 

class CaseCreate(CaseBase):
    pass

class CaseResponse(CaseBase):
    id: int
    created_at: datetime
    evidence: List[Evidence] = []
    notes: List[Note] = []

    class Config:
        from_attributes = True