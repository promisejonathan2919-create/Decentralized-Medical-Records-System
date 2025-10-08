(define-constant ERR_NOT_AUTHORIZED u100)
(define-constant ERR_INVALID_HASH u101)
(define-constant ERR_INVALID_TIMESTAMP u102)
(define-constant ERR_RECORD_EXISTS u103)
(define-constant ERR_RECORD_NOT_FOUND u104)
(define-constant ERR_INVALID_METADATA u105)
(define-constant ERR_INVALID_PATIENT u106)
(define-constant ERR_AUTHORITY_NOT_SET u107)
(define-constant ERR_INVALID_RECORD_ID u108)
(define-constant ERR_INVALID_STATUS u109)

(define-data-var next-record-id uint u0)
(define-data-var authority-contract (optional principal) none)

(define-map records
  uint
  {
    patient: principal,
    record-hash: (buff 32),
    metadata: (string-utf8 256),
    timestamp: uint,
    creator: principal,
    status: bool
  }
)

(define-map records-by-hash
  (buff 32)
  uint
)

(define-map patient-records
  principal
  (list 100 uint)
)

(define-read-only (get-record (id uint))
  (map-get? records id)
)

(define-read-only (get-record-id-by-hash (hash (buff 32)))
  (map-get? records-by-hash hash)
)

(define-read-only (get-patient-records (patient principal))
  (default-to (list) (map-get? patient-records patient))
)

(define-read-only (get-record-count)
  (var-get next-record-id)
)

(define-private (validate-hash (hash (buff 32)))
  (if (> (len hash) u0) (ok true) (err ERR_INVALID_HASH))
)

(define-private (validate-metadata (metadata (string-utf8 256)))
  (if (<= (len metadata) u256) (ok true) (err ERR_INVALID_METADATA))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height) (ok true) (err ERR_INVALID_TIMESTAMP))
)

(define-private (validate-patient (patient principal))
  (if (not (is-eq patient 'SP000000000000000000002Q6VF78)) (ok true) (err ERR_INVALID_PATIENT))
)

(define-private (validate-record-id (id uint))
  (if (< id (var-get next-record-id)) (ok true) (err ERR_INVALID_RECORD_ID))
)

(define-public (set-authority-contract (contract-principal principal))
  (begin
    (asserts! (is-none (var-get authority-contract)) (err ERR_AUTHORITY_NOT_SET))
    (asserts! (not (is-eq contract-principal 'SP000000000000000000002Q6VF78)) (err ERR_NOT_AUTHORIZED))
    (var-set authority-contract (some contract-principal))
    (ok true)
  )
)

(define-public (add-record (patient principal) (record-hash (buff 32)) (metadata (string-utf8 256)))
  (let
    (
      (record-id (var-get next-record-id))
      (authority (var-get authority-contract))
    )
    (asserts! (is-some authority) (err ERR_AUTHORITY_NOT_SET))
    (try! (validate-patient patient))
    (try! (validate-hash record-hash))
    (try! (validate-metadata metadata))
    (try! (validate-timestamp block-height))
    (asserts! (is-none (map-get? records-by-hash record-hash)) (err ERR_RECORD_EXISTS))
    (asserts! (is-some (contract-call? .patient-registry get-patient patient)) (err ERR_INVALID_PATIENT))
    (map-set records record-id
      {
        patient: patient,
        record-hash: record-hash,
        metadata: metadata,
        timestamp: block-height,
        creator: tx-sender,
        status: true
      }
    )
    (map-set records-by-hash record-hash record-id)
    (map-set patient-records patient
      (unwrap! (as-max-len? (append (get-patient-records patient) record-id) u100) (err ERR_INVALID_RECORD_ID))
    )
    (var-set next-record-id (+ record-id u1))
    (print { event: "record-added", id: record-id, patient: patient })
    (ok record-id)
  )
)

(define-public (update-record-status (record-id uint) (status bool))
  (let
    (
      (record (map-get? records record-id))
    )
    (match record
      rec
      (begin
        (asserts! (or (is-eq (get creator rec) tx-sender) (is-eq (get patient rec) tx-sender)) (err ERR_NOT_AUTHORIZED))
        (asserts! (not (is-eq (get status rec) status)) (err ERR_INVALID_STATUS))
        (map-set records record-id
          {
            patient: (get patient rec),
            record-hash: (get record-hash rec),
            metadata: (get metadata rec),
            timestamp: block-height,
            creator: (get creator rec),
            status: status
          }
        )
        (print { event: "record-status-updated", id: record-id, status: status })
        (ok true)
      )
      (err ERR_RECORD_NOT_FOUND)
    )
  )
)

(define-public (delete-record (record-id uint))
  (let
    (
      (record (map-get? records record-id))
    )
    (match record
      rec
      (begin
        (asserts! (is-eq (get patient rec) tx-sender) (err ERR_NOT_AUTHORIZED))
        (map-set records record-id
          {
            patient: (get patient rec),
            record-hash: (get record-hash rec),
            metadata: (get metadata rec),
            timestamp: (get timestamp rec),
            creator: (get creator rec),
            status: false
          }
        )
        (print { event: "record-deleted", id: record-id })
        (ok true)
      )
      (err ERR_RECORD_NOT_FOUND)
    )
  )
)