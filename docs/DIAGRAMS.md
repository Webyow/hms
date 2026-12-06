# MediCore workflow diagrams

These diagrams describe the intended connected demo domain. They are documentation of the workflow model, not proof that every transition has a complete user-interface path.

## OPD / patient journey

```mermaid
flowchart TD
  A[Patient books or walks in] --> B[Reception checks in and issues token]
  B --> C[Nurse records vitals]
  C --> D[Doctor reviews patient and allergies]
  D --> E[Doctor records consultation]
  E --> F{Orders needed?}
  F -->|Lab or scan| G[Lab or radiology worklist]
  G --> H[Sample and result entry]
  H --> I[Result verified and approved]
  I --> D
  F -->|Medicine| J[Pharmacy dispenses prescription]
  F -->|No additional order| K[Create invoice]
  J --> K
  I --> K
  K --> L[Collect patient payment or insurer share]
  L --> M[Receipt and ledger entry]
  M --> N[Patient portal displays visit, report and bill]
```

## IPD / bed lifecycle

```mermaid
stateDiagram-v2
  [*] --> Available
  Available --> Occupied: Admission
  Occupied --> Discharged: Discharge order
  Discharged --> Cleaning: Housekeeping task
  Cleaning --> Available: Cleaning verified
```

## Emergency identity resolution

```mermaid
flowchart LR
  A[Unknown emergency arrival] --> B[Create temporary patient identity]
  B --> C[Triage and treatment]
  C --> D[Search for existing registered identity]
  D --> E{Match confirmed?}
  E -->|Yes| F[Merge temporary identity into patient]
  E -->|No| G[Retain temporary identity]
  F --> H[Keep clinical and audit history linked]
  G --> H
```

## Insurance claim and settlement

```mermaid
flowchart TD
  A[Pre-authorisation request] --> B[Insurer response]
  B --> C[Create claim]
  C --> D{Insurer query?}
  D -->|Yes| E[Respond with documents]
  E --> D
  D -->|No| F[Approval or rejection]
  F --> G[Allocate insurer share]
  G --> H[Collect patient balance]
  H --> I[Reconcile invoice, payment and ledger]
```

## Procurement

```mermaid
flowchart TD
  A[Low-stock alert] --> B[Purchase order]
  B --> C[Approval]
  C --> D[Goods received]
  D --> E[Stock batch and expiry updated]
  E --> F[Vendor invoice]
  F --> G[Vendor payment]
  G --> H[Ledger reconciliation]
```

## Shared browser state

```mermaid
sequenceDiagram
  participant D as Doctor tab
  participant S as LocalStorage
  participant B as BroadcastChannel
  participant P as Pharmacy tab
  D->>S: Save prescription
  D->>B: Publish store update
  B-->>P: Notify pharmacy tab
  P->>S: Reload shared store snapshot
  P-->>P: Render prescription in worklist
```

## Money model

```mermaid
classDiagram
  Patient "1" --> "*" Visit
  Visit "1" --> "*" Order
  Visit "1" --> "0..1" Admission
  Admission --> Bed
  Visit "1" --> "0..1" Invoice
  Invoice "1" --> "*" Payment
  Invoice "1" --> "0..1" Claim
  Invoice --> LedgerEntry
  Staff "1" --> "*" Visit
  Order <|-- LabOrder
  Order <|-- Prescription
  Order <|-- Imaging
  class LedgerEntry {
    +amountPaise
    +type
    +department
    +sourceId
  }
```

All money values should be stored as integer paise. Dashboard totals must be derived from ledger entries and reconciled against source documents.
