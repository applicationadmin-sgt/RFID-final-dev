# RFID Card Module Report (SGT University)

**Reporting Period:** Dec  to 20 March  
**Prepared For:** SGT University Internal Documentation

---

## 1) What is the RFID Card Module?
The **RFID Card Module** is the part of the system that manages the complete lifecycle of RFID ID cards for the campus community. It supports:
- Creating and issuing RFID cards to the right people (students, faculty, staff)
- Managing card printing through a controlled, step-by-step process
- Keeping card status updated (active/issued/printed/collected, etc.)
- Handling card reissue/replacement requests (lost, damaged, or information-related updates)
- Providing a “My Card” experience for card holders to view their card details

In simple terms: **it ensures the RFID card process is reliable, permission-based, trackable, and easy to manage across departments.**

---

## 2) Why we built this module
Before this module, the issuance and printing process could vary across teams and departments. This module was designed to:
- Ensure **proper control** over who can issue and print cards
- Reduce **manual mistakes** by maintaining consistent card status throughout the process
- Improve **workflow clarity** across multiple roles (data entry → approvals → printing)
- Improve **accountability** with clear history of key actions in the card lifecycle
- Support **replacement/reissue scenarios** without losing track of the original card record

---

## 3) What the module supports (product capabilities)
### A) RFID Card Issuance Lifecycle
The module guides card issuance as a controlled journey:
1. A card holder is set up in the system (student/faculty/staff as applicable)
2. Required approvals are completed by the concerned department roles
3. Card printing is enabled only when the holder is ready
4. The card is printed and the system updates the card lifecycle status
5. The action is recorded for future reference and transparency

### B) Card Printing Queue & Readiness
The system includes a printing-ready workflow so that:
- Cards are not printed accidentally or out of sequence
- Printing happens only for entries that meet readiness conditions
- Teams can process print requests in an organized queue

### C) “My Card” Portal for Card Holders
Card holders (especially students/faculty/staff depending on role permissions) can access a personalized view:
- To see their card information
- To understand their card’s current status

### D) Reissue / Replacement Management
The module supports reissue requests for cases such as:
- Lost or broken cards
- Validity-related replacements
- Information updates that require a replacement

Reissue requests follow the same principle of controlled approvals and tracked progression.

---

## 4) Who uses the RFID Card Module?
The module is designed for multiple roles across SGT University:
- **SuperAdmin:** overall system control and user-level administration
- **Admin / Department Admin:** department operations and oversight
- **Department Heads:** approval authority in the card lifecycle process
- **Executives / Card Processing Staff:** data entry, photo preparation steps, and card printing operations
- **Card Holders:** view their card information through the “My Card” experience

---

## 5) Use Cases (Real-world scenarios)
### Use Case 1: New Student RFID Card Issuance
- Admissions-related staff enter student details
- Department approvals are completed
- The student becomes eligible for card printing
- The card is printed and marked as completed in the system

**Outcome:** Faster and error-resistant issuance for new intakes.

### Use Case 2: Faculty RFID Card Printing (Department-wise)
- Faculty details are processed by the concerned department
- Approvals are verified
- Cards are queued and printed through the controlled workflow

**Outcome:** Department-specific issuance with consistent tracking.

### Use Case 3: Staff RFID Card Replacement (Lost/Damaged)
- Staff request a reissue with reason
- Department approvals confirm the request
- A new card issuance/replacement flow is initiated

**Outcome:** Replacement is manageable, controlled, and traceable.

### Use Case 4: Printing Operations During Processing Days
- Executives check the list of entries that are ready for printing
- Print actions are performed in sequence
- The system updates statuses so no one prints the same item repeatedly

**Outcome:** Daily printing becomes operationally smooth.

### Use Case 5: Corrections / Updates Requiring Reissue
- If card-related information requires a replacement, reissue can be initiated
- Approvals and workflow tracking maintain system consistency

**Outcome:** Clean handling of “fix & reissue” scenarios.

---

## 6) Development Summary (Dec → 20 March)
Below is the practical progress story for this module during the reporting period:

### December (Foundation)
- Established the RFID card lifecycle foundation (card creation and linking to card holders)
- Built the base workflow structure for status handling across roles
- Prepared the groundwork for controlled card printing flow

### January (Workflow Strengthening)
- Improved approvals flow so printing can only happen after the correct readiness stage
- Strengthened role-based access so each action is performed by the right responsibility level
- Improved organization of card processing and printing readiness

### February (Operational Completion)
- Continued refinements to ensure card lifecycle is consistent across student/faculty/staff scenarios
- Enhanced reissue handling to properly track request progression and decisions
- Improved the “My Card” viewing experience for card holders

### Up to 20 March (Final Integration & Stabilization)
- Final round of integration improvements across the card issuance and printing workflows
- Ensured smoother coordination between approvals and printing stages
- Prepared module output for stable daily operations and internal usage

---

## 7) Key Outcomes / Benefits
- **Controlled processing:** Only authorized roles can perform key card actions
- **Reduced errors:** Status-based progression reduces confusion and wrong actions
- **Faster operations:** Printing queue improves daily processing speed
- **Better transparency:** Lifecycle tracking supports accountability and clear history
- **Reissue support included:** Lost/damaged replacements are handled through the same structured process

---

## 8) Conclusion
The RFID Card Module delivers a structured and trackable way to issue, print, and manage RFID ID cards across SGT University. It unifies the card process into a controlled workflow that supports multiple departments and provides a clear experience for both internal staff and card holders.

**Status:** Completed with operational-ready workflow improvements for the reporting period (Dec → 20 March).

