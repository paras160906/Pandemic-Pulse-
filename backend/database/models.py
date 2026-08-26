from sqlalchemy import Column, Integer, BigInteger, String, Float, Date, ForeignKey, UniqueConstraint, Numeric
from sqlalchemy.orm import relationship
from backend.database.connection import Base

class Country(Base):
    __tablename__ = "countries"

    country_id = Column(Integer, primary_key=True, index=True)
    country_name = Column(String, unique=True, nullable=False, index=True)
    population = Column(BigInteger, nullable=True)
    gdp = Column(Float, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    region = Column(String, nullable=True)

    disease_records = relationship("DiseaseData", back_populates="country", cascade="all, delete-orphan")
    hospital_data = relationship("Hospital", back_populates="country", uselist=False, cascade="all, delete-orphan")
    predictions = relationship("Prediction", back_populates="country", cascade="all, delete-orphan")


class DiseaseData(Base):
    __tablename__ = "disease_data"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, nullable=False, index=True)
    country_id = Column(Integer, ForeignKey("countries.country_id", ondelete="CASCADE"), nullable=False, index=True)
    
    confirmed = Column(BigInteger, default=0)
    recovered = Column(BigInteger, default=0)
    deaths = Column(BigInteger, default=0)
    active = Column(BigInteger, default=0)
    tests = Column(BigInteger, default=0)
    vaccinated = Column(BigInteger, default=0)
    boosters = Column(BigInteger, default=0)
    
    daily_new_cases = Column(BigInteger, default=0)
    daily_new_deaths = Column(BigInteger, default=0)
    cases_rolling_7d = Column(Float, default=0.0)
    deaths_rolling_7d = Column(Float, default=0.0)
    mortality_rate = Column(Float, default=0.0)
    recovery_rate = Column(Float, default=0.0)
    vaccination_pct = Column(Float, default=0.0)

    country = relationship("Country", back_populates="disease_records")

    __table_args__ = (
        UniqueConstraint('date', 'country_id', name='uq_date_country'),
    )


class Hospital(Base):
    __tablename__ = "hospitals"

    country_id = Column(Integer, ForeignKey("countries.country_id", ondelete="CASCADE"), primary_key=True)
    hospital_beds = Column(Float, default=0.0)
    icu_beds = Column(Float, default=0.0)
    doctors_per_1000 = Column(Float, default=0.0)
    healthcare_index = Column(Float, default=0.0)

    country = relationship("Country", back_populates="hospital_data")


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    country_id = Column(Integer, ForeignKey("countries.country_id", ondelete="CASCADE"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    predicted_cases = Column(BigInteger, default=0)
    predicted_deaths = Column(BigInteger, default=0)
    confidence = Column(Float, default=0.0)
    predicted_cases_lower = Column(BigInteger, default=0)
    predicted_cases_upper = Column(BigInteger, default=0)
    predicted_deaths_lower = Column(BigInteger, default=0)
    predicted_deaths_upper = Column(BigInteger, default=0)

    country = relationship("Country", back_populates="predictions")

    __table_args__ = (
        UniqueConstraint('date', 'country_id', name='uq_pred_date_country'),
    )
