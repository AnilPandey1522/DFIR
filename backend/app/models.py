from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime

class Case(Base):
    __tablename__ = "cases"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String)
    status = Column(String, default="active")
    created_at = Column(DateTime, default=datetime.utcnow)

    evidence = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    notes = relationship("Note", back_populates="case", cascade="all, delete-orphan")

class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"))
    file_name = Column(String)
    file_type = Column(String)
    file_size = Column(Integer)
    md5_hash = Column(String)
    sha256_hash = Column(String)
    metadata_content = Column(Text, default="No metadata found") 
    upload_time = Column(DateTime, default=datetime.utcnow)

    case = relationship("Case", back_populates="evidence")
    
    # --- NEW RELATIONSHIP FOR COC ---
    # This allows you to access logs using evidence_instance.coc_logs
    coc_logs = relationship("ChainOfCustody", back_populates="evidence", cascade="all, delete-orphan")

class ChainOfCustody(Base):
    __tablename__ = "chain_of_custody"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id"))
    
    action = Column(String)       # e.g., "Initial Upload", "Integrity Check", "Deleted"
    custodian = Column(String)    # Who performed the action (e.g., "Investigator_Admin")
    timestamp = Column(DateTime, default=datetime.utcnow)
    notes = Column(Text, nullable=True) # Any additional forensic details

    evidence = relationship("Evidence", back_populates="coc_logs")

class Note(Base):
    __tablename__ = "notes"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"))
    content = Column(String)
    author = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

    case = relationship("Case", back_populates="notes")