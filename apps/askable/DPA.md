# Data Processing Agreement (DPA)

**Version:** 1.0  
**Effective Date:** [Date]  
**Last Updated:** [Date]  
**Status:** Template - To be customized per customer

---

## Parties

**Data Controller**: [Customer Name]  
**Data Processor**: Gentic AI / Askable Platform  
**Service**: Askable Voice AI Widget Service

---

## 1. Definitions

**"Agreement"** means this Data Processing Agreement and any schedules or appendices attached to it.

**"Controller"** means the entity which determines the purposes and means of the processing of Personal Data.

**"Processor"** means the entity which processes Personal Data on behalf of the Controller.

**"Personal Data"** means any information relating to an identified or identifiable natural person ("Data Subject").

**"Processing"** means any operation or set of operations performed on Personal Data, including collection, recording, organization, structuring, storage, adaptation, alteration, retrieval, consultation, use, disclosure by transmission, dissemination or otherwise making available, alignment or combination, restriction, erasure or destruction.

**"Voice Data"** means audio recordings, transcriptions, and any metadata associated with voice interactions processed through the Askable Voice AI Widget Service.

**"Data Subject"** means the natural person to whom Personal Data relates.

**"GDPR"** means Regulation (EU) 2016/679 (General Data Protection Regulation).

**"SOC 2"** means System and Organization Controls 2, a framework for security, availability, processing integrity, confidentiality, and privacy.

**"Privacy by Design"** means the approach that promotes privacy and data protection compliance from the start, embedding privacy into the design and architecture of IT systems and business practices.

---

## 2. Scope and Purpose

This DPA governs the processing of Personal Data, including Voice Data, by the Processor on behalf of the Controller in connection with the Askable Voice AI Widget Service.

**Services Covered**:
- Voice AI widget integration on Controller's website
- Real-time voice conversation processing
- Audio transcription and analysis
- Conversation summary generation
- Session management and analytics

**Data Types Processed**:
- Voice audio recordings (temporary, not stored)
- Voice transcriptions (conversation transcripts)
- Conversation summaries
- Session metadata (session IDs, timestamps, IP addresses)
- Browser fingerprints (for quota management)
- User preferences and settings

---

## 3. Privacy by Design Implementation

The Processor has implemented Privacy by Design principles throughout the Askable Voice AI Widget Service:

### 3.1 Data Minimization

**Implementation**:
- ✅ Only collects data necessary for service functionality
- ✅ Voice audio is processed in real-time and not stored
- ✅ Transcripts stored only for business purposes (conversation summaries)
- ✅ Browser fingerprints used only for quota management
- ✅ Session data automatically deleted after 1 hour
- ✅ No unnecessary data collection or retention

**Evidence**:
- Voice audio streams are processed in real-time without persistent storage
- Conversation transcripts are retained for 90 days maximum (configurable)
- Session data in Redis has 1-hour TTL
- Browser fingerprints are hashed and used only for quota tracking

### 3.2 Purpose Limitation

**Implementation**:
- ✅ Data collected only for stated purposes:
  - Voice conversation processing
  - Service improvement and analytics
  - Security and fraud prevention
  - Compliance and audit requirements
- ✅ Data not used for purposes other than those specified
- ✅ No secondary use without explicit consent

**Evidence**:
- Clear purpose statements in privacy policy
- Data processing documented in system architecture
- No data sharing with third parties except as specified

### 3.3 Storage Limitation

**Implementation**:
- ✅ Automated data retention policies
- ✅ Automatic deletion after retention period
- ✅ Data lifecycle management (Active → Archived → Deleted)
- ✅ Configurable retention periods by data type

**Retention Periods**:
- Voice audio: Not stored (real-time processing only)
- Conversation transcripts: 90 days (configurable)
- Conversation summaries: 1 year (configurable)
- Session data: 1 hour (automatic expiration)
- Audit logs: 7 years (compliance requirement)

**Evidence**:
- Automated deletion jobs run daily
- Retention policies documented and enforced
- Data archival system for long-term storage

### 3.4 Security by Design

**Implementation**:
- ✅ Encryption in transit (TLS 1.2+ for all connections)
- ✅ Encryption at rest (planned implementation)
- ✅ Access controls and authentication
- ✅ Secure session management
- ✅ Input validation and sanitization
- ✅ Memory exhaustion attack prevention
- ✅ Rate limiting and quota management

**Security Measures**:
- All API endpoints enforce HTTPS/WSS
- WebSocket connections use WSS (WebSocket Secure)
- API keys stored server-side only
- Ephemeral tokens for session authentication
- Origin validation and domain allowlisting
- IP-based and fingerprint-based rate limiting

**Evidence**:
- Security documentation (SECURITY.md)
- Encryption implementation details
- Access control mechanisms
- Security monitoring and logging

### 3.5 Transparency

**Implementation**:
- ✅ Clear privacy policy
- ✅ Data processing notices
- ✅ Consent management (planned)
- ✅ User rights information
- ✅ Data processing documentation

**Evidence**:
- Privacy policy available on website
- Data processing information in widget documentation
- Clear communication of data usage

### 3.6 Accountability

**Implementation**:
- ✅ Comprehensive audit logging
- ✅ Data processing records
- ✅ Security monitoring
- ✅ Incident response procedures
- ✅ Regular security assessments

**Evidence**:
- Audit log system (7-year retention)
- Security event monitoring
- Incident response documentation
- Compliance documentation

---

## 4. Data Processing Details

### 4.1 Categories of Data Subjects

- Website visitors using the voice widget
- End users of Controller's services
- Customer support interactions

### 4.2 Categories of Personal Data

| Category | Examples | Purpose | Retention |
|----------|----------|---------|-----------|
| **Voice Audio** | Real-time audio streams | Conversation processing | Not stored (real-time only) |
| **Voice Transcriptions** | Text transcripts of conversations | Conversation analysis, summaries | 90 days |
| **Conversation Summaries** | AI-generated summaries | Business intelligence, reporting | 1 year |
| **Session Metadata** | Session IDs, timestamps, IP addresses | Session management, security | 1 hour (session), 90 days (logs) |
| **Browser Fingerprints** | Hashed browser characteristics | Quota management, abuse prevention | 1 year |
| **User Preferences** | Language, settings | Service personalization | Duration of session |

### 4.3 Processing Operations

**Operations Performed**:
1. **Collection**: Receiving voice audio and metadata from widget
2. **Recording**: Transcribing voice to text (real-time)
3. **Storage**: Storing transcripts and summaries (temporary)
4. **Analysis**: Generating conversation summaries
5. **Transmission**: Sending responses back to user
6. **Deletion**: Automatic deletion after retention period

**Processing Locations**:
- Primary: [Data Center Location]
- Backup/Replication: [Backup Location]
- Third-party services: Google Gemini API (for AI processing)

**Sub-processors**: See Section 8

### 4.4 Legal Basis for Processing

**Controller's Legal Basis** (as determined by Controller):
- [ ] Consent
- [ ] Contract performance
- [ ] Legal obligation
- [ ] Legitimate interests
- [ ] Other: _______________

**Processor's Legal Basis**:
- Processing necessary for performance of service contract
- Processing in accordance with Controller's instructions
- Compliance with legal obligations

---

## 5. Processor Obligations

### 5.1 Processing Instructions

The Processor shall:
- ✅ Process Personal Data only in accordance with Controller's documented instructions
- ✅ Not process Personal Data for purposes other than those specified in this DPA
- ✅ Not transfer Personal Data to third countries without Controller's authorization
- ✅ Not engage another processor without Controller's prior written consent
- ✅ Implement appropriate technical and organizational measures

### 5.2 Security Measures

The Processor has implemented the following security measures:

**Technical Measures**:
- Encryption in transit (TLS 1.2+)
- Encryption at rest (planned - see SECURITY.md)
- Access controls and authentication
- Secure session management
- Input validation and sanitization
- Memory exhaustion attack prevention
- Rate limiting and quota management
- WebSocket security (WSS, message validation)
- Session isolation

**Organizational Measures**:
- Security policies and procedures
- Employee training on data protection
- Access controls and role-based permissions
- Regular security assessments
- Incident response procedures
- Audit logging and monitoring

**Evidence**: See SECURITY.md for detailed security implementation

### 5.3 Data Subject Rights

The Processor shall assist the Controller in responding to Data Subject requests:

**Right to Access**:
- Provide mechanism for Data Subjects to request their data
- Export data in machine-readable format (JSON)
- Response within 30 days (GDPR requirement)

**Right to Rectification**:
- Provide mechanism to correct inaccurate data
- Update data upon Controller's instruction

**Right to Erasure** ("Right to be Forgotten"):
- Delete Personal Data upon Controller's instruction
- Immediate soft delete, hard delete within 24 hours
- Confirm deletion to Controller

**Right to Data Portability**:
- Export data in structured, machine-readable format
- Provide data export API

**Right to Object**:
- Honor opt-out requests
- Stop processing upon Controller's instruction

**Right to Restrict Processing**:
- Restrict processing upon Controller's instruction
- Maintain data but not process it

**Implementation Status**: See Section 6

### 5.4 Data Breach Notification

**Processor Obligations**:
- ✅ Notify Controller without undue delay (within 72 hours for GDPR)
- ✅ Provide detailed information about the breach
- ✅ Assist Controller in breach notification to authorities
- ✅ Assist Controller in notifying affected Data Subjects
- ✅ Document all breaches

**Breach Information Required**:
- Nature of the breach
- Categories and approximate number of Data Subjects affected
- Categories and approximate number of records affected
- Likely consequences of the breach
- Measures taken or proposed to address the breach

**Evidence**: Incident response procedures documented

### 5.5 Data Protection Impact Assessment (DPIA)

The Processor shall:
- ✅ Assist Controller in conducting DPIAs when required
- ✅ Provide information about processing operations
- ✅ Implement measures to address identified risks
- ✅ Document DPIA findings

**Current Status**: DPIA documentation available upon request

### 5.6 Records of Processing

The Processor maintains records of processing activities including:
- ✅ Categories of processing
- ✅ Categories of Data Subjects
- ✅ Categories of Personal Data
- ✅ Recipients of Personal Data
- ✅ Transfers to third countries
- ✅ Retention periods
- ✅ Security measures

**Evidence**: Processing records maintained in audit logs

---

## 6. Controller Obligations

### 6.1 Lawful Basis

The Controller is responsible for:
- Determining the lawful basis for processing
- Obtaining necessary consents from Data Subjects
- Providing privacy notices to Data Subjects
- Responding to Data Subject requests

### 6.2 Instructions

The Controller shall:
- Provide clear, documented instructions for processing
- Not instruct Processor to process data unlawfully
- Ensure processing instructions comply with applicable laws

### 6.3 Consent Management

The Controller is responsible for:
- Obtaining valid consent from Data Subjects (where consent is the legal basis)
- Managing consent withdrawal
- Maintaining consent records
- Providing consent UI/mechanism (Processor can provide widget)

**Note**: Processor can provide consent management widget, but Controller remains responsible for legal compliance.

---

## 7. Sub-processors

### 7.1 Authorized Sub-processors

The Processor uses the following sub-processors:

| Sub-processor | Service | Location | Purpose | Data Types |
|--------------|---------|----------|---------|------------|
| **Google Cloud Platform** | Gemini AI API | United States | Voice AI processing, transcription | Voice audio (temporary), transcripts |
| **Upstash** | Redis Service | [Location] | Session storage, quota management | Session data, fingerprints |
| **Supabase** | Database Service | [Location] | Data storage | Transcripts, summaries, configurations |
| **[Hosting Provider]** | Infrastructure | [Location] | Application hosting | All data types (in transit) |

### 7.2 Sub-processor Requirements

All sub-processors are required to:
- ✅ Comply with GDPR requirements
- ✅ Implement appropriate security measures
- ✅ Enter into data processing agreements
- ✅ Provide audit rights to Processor
- ✅ Notify Processor of data breaches

### 7.3 Sub-processor Changes

- Processor will notify Controller of any new sub-processors
- Controller has 30 days to object to new sub-processors
- If Controller objects, Processor will either:
  - Not use the sub-processor, or
  - Terminate the affected service

### 7.4 International Transfers

**Transfers to Third Countries**:
- Google Gemini API: United States
- Standard Contractual Clauses (SCCs) in place
- Adequate safeguards implemented

**Transfer Mechanisms**:
- ✅ Standard Contractual Clauses (EU Commission approved)
- ✅ Adequacy decisions (where applicable)
- ✅ Other approved transfer mechanisms

---

## 8. Technical and Organizational Measures

### 8.1 Security Measures (SOC 2 Alignment)

**Security (Common Criteria 6.x)**:
- ✅ Access controls and authentication
- ✅ Encryption in transit (TLS 1.2+)
- ✅ Encryption at rest (planned)
- ✅ Network security
- ✅ Vulnerability management
- ✅ Security monitoring and logging

**Availability (Common Criteria 7.x)**:
- ✅ System redundancy
- ✅ Backup and recovery procedures
- ✅ Disaster recovery plan
- ✅ Monitoring and alerting

**Processing Integrity (Common Criteria 8.x)**:
- ✅ Input validation
- ✅ Output validation
- ✅ Error handling
- ✅ Data quality controls

**Confidentiality (Common Criteria 6.x)**:
- ✅ Encryption
- ✅ Access controls
- ✅ Data classification
- ✅ Confidentiality agreements

**Privacy (Common Criteria 6.x)**:
- ✅ Privacy by Design implementation
- ✅ Data minimization
- ✅ Purpose limitation
- ✅ Retention policies
- ✅ Data subject rights
- ✅ Breach notification

### 8.2 Organizational Measures

**Governance**:
- ✅ Data protection policies
- ✅ Security policies
- ✅ Incident response procedures
- ✅ Regular security assessments
- ✅ Employee training

**Access Controls**:
- ✅ Role-based access control (RBAC)
- ✅ Principle of least privilege
- ✅ Regular access reviews
- ✅ Multi-factor authentication (where applicable)

**Monitoring**:
- ✅ Security event monitoring
- ✅ Audit logging (7-year retention)
- ✅ Anomaly detection
- ✅ Regular security reviews

---

## 9. Data Retention and Deletion

### 9.1 Retention Periods

| Data Type | Retention Period | Legal Basis | Deletion Method |
|-----------|----------------|------------|-----------------|
| Voice Audio | Not stored | Real-time processing | N/A |
| Conversation Transcripts | 90 days | Business purpose | Automated deletion |
| Conversation Summaries | 1 year | Business intelligence | Automated deletion |
| Session Data | 1 hour | Session management | Automatic expiration |
| Audit Logs | 7 years | Legal/compliance | Automated archival |
| Browser Fingerprints | 1 year | Quota management | Automated deletion |

**Note**: Retention periods are configurable and can be adjusted based on Controller's requirements and legal obligations.

### 9.2 Deletion Procedures

**Automatic Deletion**:
- ✅ Daily automated deletion jobs
- ✅ Retention period enforcement
- ✅ Soft delete → Hard delete process
- ✅ Deletion confirmation and logging

**Manual Deletion**:
- ✅ Data Subject request deletion (within 30 days)
- ✅ Controller-initiated deletion
- ✅ Legal hold override
- ✅ Deletion confirmation

**Deletion Confirmation**:
- Processor will confirm deletion to Controller
- Deletion logged in audit trail
- Backup data deleted within retention period

### 9.3 Legal Hold

If Controller places data under legal hold:
- ✅ Processor will suspend automatic deletion
- ✅ Data will be retained until legal hold is lifted
- ✅ Legal hold status tracked and logged
- ✅ Additional storage costs may apply

---

## 10. Audit and Compliance

### 10.1 Audit Rights

**Controller's Audit Rights**:
- ✅ Right to audit Processor's compliance with this DPA
- ✅ Right to request audit reports
- ✅ Right to conduct on-site audits (with reasonable notice)
- ✅ Right to review security documentation

**Audit Scope**:
- Security measures implementation
- Data processing procedures
- Compliance with this DPA
- Sub-processor compliance

**Audit Process**:
1. Controller provides 30 days written notice
2. Audit conducted during business hours
3. Processor provides necessary access and documentation
4. Audit findings documented
5. Remediation plan for any findings

### 10.2 Compliance Certifications

**Processor Certifications** (Current/Planned):
- ✅ SOC 2 Type II (planned)
- ✅ ISO 27001 (planned)
- ✅ GDPR compliance documentation
- ✅ Security documentation (SECURITY.md)

**Certification Access**:
- Controller may request copies of certifications
- Certifications updated annually
- Significant changes communicated to Controller

### 10.3 Compliance Reporting

**Regular Reporting**:
- ✅ Annual compliance report
- ✅ Security incident reports (as needed)
- ✅ Sub-processor changes (as needed)
- ✅ Significant changes to processing (as needed)

---

## 11. Data Subject Rights Implementation

### 11.1 Current Implementation Status

| Right | Status | Implementation | Response Time |
|-------|--------|----------------|---------------|
| **Right to Access** | ⚠️ Planned | Data export API | 30 days |
| **Right to Rectification** | ❌ Not Started | Data correction API | 30 days |
| **Right to Erasure** | ⚠️ Partial | Data deletion API | 24 hours |
| **Right to Data Portability** | ⚠️ Planned | JSON export API | 30 days |
| **Right to Object** | ❌ Not Started | Opt-out mechanism | Immediate |
| **Right to Restrict Processing** | ❌ Not Started | Processing restriction | Immediate |

### 11.2 Request Handling Process

**Request Flow**:
1. Data Subject submits request to Controller
2. Controller verifies identity
3. Controller forwards request to Processor (if needed)
4. Processor processes request
5. Processor provides response to Controller
6. Controller responds to Data Subject

**Processor Assistance**:
- Processor will assist Controller in responding to requests
- Processor will provide data in requested format
- Processor will confirm deletion/restriction
- Processor will log all requests for audit

### 11.3 Request APIs

**Planned Endpoints**:
- `GET /api/compliance/export?sessionId={id}` - Data export
- `DELETE /api/compliance/delete?sessionId={id}` - Data deletion
- `PATCH /api/compliance/correct?sessionId={id}` - Data correction
- `POST /api/compliance/restrict?sessionId={id}` - Restrict processing
- `POST /api/compliance/opt-out?sessionId={id}` - Opt-out

**Response Format**: JSON with standardized structure

---

## 12. Data Breach Procedures

### 12.1 Breach Detection

**Monitoring**:
- ✅ Security event monitoring
- ✅ Anomaly detection
- ✅ Access logging
- ✅ Regular security reviews

**Detection Triggers**:
- Unauthorized access attempts
- Unusual data access patterns
- System intrusions
- Data exfiltration attempts
- Loss of encryption keys

### 12.2 Breach Notification

**Processor to Controller**:
- ✅ Notification within 72 hours (GDPR requirement)
- ✅ Detailed breach information
- ✅ Impact assessment
- ✅ Remediation measures

**Breach Information**:
- Nature of breach
- Categories of Data Subjects affected
- Approximate number of records
- Likely consequences
- Measures taken/proposed

**Controller to Authorities**:
- Controller responsible for notifying supervisory authority
- Processor will assist with notification
- Processor will provide necessary information

**Controller to Data Subjects**:
- Controller responsible for notifying Data Subjects
- Processor will assist with notification
- Notification without undue delay (GDPR: 72 hours if high risk)

### 12.3 Breach Response

**Immediate Actions**:
1. Contain breach
2. Assess impact
3. Notify Controller
4. Document breach
5. Implement remediation

**Remediation Measures**:
- Patch vulnerabilities
- Revoke compromised credentials
- Enhance security measures
- Update procedures
- Conduct post-incident review

---

## 13. International Data Transfers

### 13.1 Transfer Locations

**Data Processing Locations**:
- Primary: [Location]
- Backup/Replication: [Location]
- Sub-processors: See Section 7

**Third Country Transfers**:
- Google Gemini API: United States
- Other sub-processors: [List]

### 13.2 Transfer Safeguards

**Mechanisms Used**:
- ✅ Standard Contractual Clauses (SCCs) - EU Commission approved
- ✅ Adequacy decisions (where applicable)
- ✅ Binding Corporate Rules (if applicable)
- ✅ Other approved mechanisms

**SCC Implementation**:
- SCCs incorporated into sub-processor agreements
- SCCs available for Controller review
- Regular review of transfer mechanisms

### 13.3 Transfer Documentation

**Documentation Maintained**:
- ✅ Transfer mechanism documentation
- ✅ Sub-processor agreements
- ✅ Transfer impact assessments
- ✅ Regular review records

---

## 14. Liability and Indemnification

### 14.1 Processor Liability

**Limitations**:
- Processor liable only for damages caused by breach of this DPA
- Liability limited to direct damages
- Exclusions for indirect, consequential, or special damages (as permitted by law)

**Exceptions**:
- Willful misconduct
- Gross negligence
- Breach of confidentiality obligations

### 14.2 Controller Liability

Controller is responsible for:
- Lawful basis for processing
- Obtaining necessary consents
- Providing accurate instructions
- Compliance with applicable laws

### 14.3 Indemnification

Each party will indemnify the other for:
- Breaches of this DPA
- Violations of applicable data protection laws
- Third-party claims arising from party's breach

---

## 15. Term and Termination

### 15.1 Term

This DPA remains in effect for as long as:
- The service agreement is in effect, or
- Personal Data is being processed

### 15.2 Termination

**Termination Scenarios**:
- Service agreement termination
- Mutual agreement
- Material breach (with cure period)
- Legal requirement

### 15.3 Post-Termination Obligations

Upon termination, Processor shall:
- ✅ Return all Personal Data to Controller, or
- ✅ Delete all Personal Data (Controller's choice)
- ✅ Delete existing copies (unless storage required by law)
- ✅ Provide deletion confirmation
- ✅ Return or destroy any documentation

**Return/Deletion Timeline**:
- Within 30 days of termination
- Extended if legal hold applies
- Confirmation provided within 7 days

---

## 16. General Provisions

### 16.1 Governing Law

This DPA is governed by:
- [Jurisdiction] law
- GDPR (where applicable)
- Other applicable data protection laws

### 16.2 Dispute Resolution

**Process**:
1. Good faith negotiation (30 days)
2. Mediation (if negotiation fails)
3. Arbitration or litigation (as specified in service agreement)

### 16.3 Amendments

**Amendment Process**:
- Amendments in writing
- Signed by both parties
- Reflecting changes in law or processing
- Regular review (annually)

### 16.4 Severability

If any provision is invalid or unenforceable:
- Remaining provisions remain in effect
- Invalid provision replaced with valid equivalent

### 16.5 Entire Agreement

This DPA, together with the service agreement, constitutes the entire agreement regarding data processing.

---

## 17. Signatures

**Data Controller**:

Name: _________________________  
Title: _________________________  
Signature: _____________________  
Date: _________________________

**Data Processor**:

Name: _________________________  
Title: _________________________  
Signature: _____________________  
Date: _________________________

---

## Appendix A: Technical and Organizational Measures

### A.1 Security Measures

**Encryption**:
- ✅ TLS 1.2+ for all data in transit
- ⚠️ Encryption at rest (planned - see SECURITY.md)
- ✅ Secure key management
- ✅ Key rotation procedures

**Access Controls**:
- ✅ Role-based access control (RBAC)
- ✅ Principle of least privilege
- ✅ Multi-factor authentication (where applicable)
- ✅ Regular access reviews
- ✅ Session management

**Network Security**:
- ✅ Firewall rules
- ✅ DDoS protection
- ✅ Intrusion detection
- ✅ Network segmentation
- ✅ VPN for administrative access

**Application Security**:
- ✅ Input validation
- ✅ Output sanitization
- ✅ Secure coding practices
- ✅ Regular security testing
- ✅ Vulnerability management

**Monitoring and Logging**:
- ✅ Security event monitoring
- ✅ Audit logging (7-year retention)
- ✅ Anomaly detection
- ✅ Real-time alerting
- ✅ Log integrity protection

### A.2 Organizational Measures

**Governance**:
- ✅ Data protection policies
- ✅ Security policies
- ✅ Privacy by Design principles
- ✅ Regular policy reviews
- ✅ Employee training

**Incident Management**:
- ✅ Incident response procedures
- ✅ Breach notification procedures
- ✅ Regular incident reviews
- ✅ Post-incident improvements

**Business Continuity**:
- ✅ Backup procedures
- ✅ Disaster recovery plan
- ✅ Business continuity plan
- ✅ Regular testing

---

## Appendix B: Sub-processor List

### Current Sub-processors

| Sub-processor | Service | Location | Data Types | Safeguards |
|---------------|---------|----------|------------|------------|
| Google Cloud Platform | Gemini AI API | United States | Voice audio (temp), transcripts | SCCs, Encryption |
| Upstash | Redis Service | [Location] | Session data, fingerprints | Encryption, Access controls |
| Supabase | Database Service | [Location] | Transcripts, summaries | Encryption, Access controls |
| [Hosting Provider] | Infrastructure | [Location] | All (in transit) | Encryption, Security measures |

**Last Updated**: [Date]  
**Next Review**: [Date]

---

## Appendix C: Data Processing Records

### Processing Activities

**Activity 1: Voice Conversation Processing**
- Purpose: Provide voice AI widget service
- Data Types: Voice audio, transcripts, metadata
- Data Subjects: Website visitors
- Recipients: Google Gemini API
- Retention: 90 days (transcripts), not stored (audio)
- Security: Encryption, access controls

**Activity 2: Conversation Summary Generation**
- Purpose: Business intelligence, reporting
- Data Types: Conversation summaries, metadata
- Data Subjects: Website visitors
- Recipients: Internal systems
- Retention: 1 year
- Security: Encryption, access controls

**Activity 3: Session Management**
- Purpose: Session tracking, quota management
- Data Types: Session IDs, fingerprints, metadata
- Data Subjects: Website visitors
- Recipients: Internal systems
- Retention: 1 hour (session), 1 year (fingerprints)
- Security: Encryption, access controls

---

## Appendix D: Contact Information

### Data Protection Officer (DPO)

**Name**: [Name]  
**Email**: admin@gentic.in  
**Phone**: [Phone]  
**Address**: [Address]

### Security Team

**Email**: security@gentic.in  
**Phone**: [Phone]

### Legal/Compliance

**Email**: admin@gentic.in  
**Phone**: [Phone]

---

## Document Control

**Version History**:
- v1.0 - [Date] - Initial version

**Review Schedule**: Annually or upon significant changes

**Next Review Date**: [Date]

**Approved By**:
- [Name], [Title] - [Date]
- [Name], [Title] - [Date]

---

**This DPA is a template and should be customized for each customer engagement. Legal review is recommended before execution.**
