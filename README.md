# 🩺 Decentralized Medical Records System

Welcome to a secure, patient-centric medical records system built on the Stacks blockchain! This project empowers patients to control their medical data, ensures privacy, and enables seamless sharing with healthcare providers while maintaining immutability and transparency.

## ✨ Features

🔒 **Patient-Controlled Access**: Patients own and manage access to their medical records.  
📜 **Immutable Records**: Store encrypted medical records with timestamps for auditability.  
🔄 **Interoperability**: Share records securely with doctors, hospitals, or insurers.  
✅ **Verification**: Prove authenticity of records without exposing sensitive data.  
🛡️ **Emergency Access**: Grant temporary access for emergencies.  
📊 **Audit Trail**: Track who accessed or modified records.

## 🛠 How It Works

**For Patients**  
- Register as a patient and create a unique profile.  
- Upload encrypted medical records (e.g., diagnoses, prescriptions) with metadata (e.g., date, doctor).  
- Grant or revoke access to specific healthcare providers or institutions.  
- Set emergency access permissions for critical situations.  

**For Healthcare Providers**  
- Request access to patient records with patient approval.  
- Add new records (e.g., test results, treatment plans) to a patient’s profile.  
- Verify the authenticity of records using cryptographic proofs.  

**For Auditors/Insurers**  
- Access an immutable audit trail to verify record integrity.  
- Confirm patient consent for data sharing without viewing sensitive details.

## 📑 Smart Contracts

This project uses 6 Clarity smart contracts to manage the system:

1. **PatientRegistry**: Registers patients and stores their profile data (e.g., public key, encrypted metadata).  
2. **RecordStorage**: Stores encrypted medical records with unique hashes and timestamps.  
3. **AccessControl**: Manages permissions for record access (grant/revoke).  
4. **EmergencyAccess**: Handles temporary access for emergencies with predefined rules.  
5. **AuditTrail**: Logs all record access and modifications for transparency.  
6. **RecordVerification**: Verifies the authenticity of records using hashes.

### PatientRegistry
- **Purpose**: Onboards patients and assigns unique IDs.  
- **Functions**:  
  - `register-patient`: Creates a patient profile with public key and metadata.  
  - `update-profile`: Updates non-sensitive profile details.  
  - `get-patient-details`: Retrieves public profile data.

### RecordStorage
- **Purpose**: Stores encrypted medical records securely.  
- **Functions**:  
  - `add-record`: Adds a new record with hash, timestamp, and metadata.  
  - `get-record`: Retrieves record metadata (not the encrypted content).  
  - `delete-record`: Marks a record as inactive (with patient consent).

### AccessControl
- **Purpose**: Manages who can access a patient’s records.  
- **Functions**:  
  - `grant-access`: Grants read/write access to a principal (e.g., doctor).  
  - `revoke-access`: Revokes access for a principal.  
  - `check-access`: Verifies if a principal has access.

### EmergencyAccess
- **Purpose**: Allows temporary access to records in emergencies.  
- **Functions**:  
  - `set-emergency-contact`: Designates trusted contacts for emergency access.  
  - `request-emergency-access`: Grants temporary access with time limits.  
  - `end-emergency-access`: Terminates access after use.

### AuditTrail
- **Purpose**: Tracks all interactions with records for transparency.  
- **Functions**:  
  - `log-access`: Records when a principal accesses a record.  
  - `log-modification`: Logs changes to records.  
  - `get-audit-log`: Retrieves audit trail for a patient or record.

### RecordVerification
- **Purpose**: Verifies record authenticity without exposing data.  
- **Functions**:  
  - `verify-record`: Confirms a record’s hash matches the stored hash.  
  - `get-record-hash`: Retrieves the hash for external verification.

## 🚀 Getting Started

1. **Setup**: Deploy the smart contracts on the Stacks blockchain using the Clarity development environment.  
2. **Patient Onboarding**: Call `register-patient` to create a patient profile.  
3. **Record Management**: Use `add-record` to store encrypted records and `grant-access` to share with providers.  
4. **Verification**: Use `verify-record` to confirm record authenticity.  
5. **Emergency Access**: Configure emergency contacts with `set-emergency-contact`.  
6. **Audit**: Review access logs via `get-audit-log`.

## 🛠 Tech Stack
- **Blockchain**: Stacks  
- **Smart Contract Language**: Clarity  
- **Encryption**: Off-chain encryption of records (e.g., AES-256) before storage.  
- **Frontend (Optional)**: A web app for patients and providers to interact with contracts.

## 🌍 Real-World Impact
- **Problem Solved**: Lack of patient control over medical data, fragmented healthcare systems, and privacy concerns.  
- **Benefits**:  
  - Patients control who sees their data.  
  - Interoperable records reduce errors and improve care.  
  - Immutable audit trails ensure trust and compliance.  
  - Emergency access saves lives without compromising privacy.

## 📝 Example Workflow
1. Alice registers via `PatientRegistry` and uploads an encrypted MRI scan to `RecordStorage`.  
2. She grants access to her doctor using `AccessControl`.  
3. The doctor adds a diagnosis to Alice’s record.  
4. An insurer verifies the diagnosis using `RecordVerification`.  
5. In an emergency, a hospital uses `EmergencyAccess` to view Alice’s records.  
6. Alice checks the `AuditTrail` to confirm all accesses were authorized.

## 🔐 Security Considerations
- Records are encrypted off-chain to protect sensitive data.  
- Clarity’s type safety prevents common smart contract vulnerabilities.  
- Access control ensures only authorized parties view records.  
- Audit trails provide transparency for all actions.

## 🛠 Future Enhancements
- Integrate with decentralized identity systems for patient authentication.  
- Add support for wearable device data (e.g., heart rate monitors).  
- Enable cross-chain interoperability for broader adoption.