import { describe, it, expect, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_HASH = 101;
const ERR_INVALID_TIMESTAMP = 102;
const ERR_RECORD_EXISTS = 103;
const ERR_RECORD_NOT_FOUND = 104;
const ERR_INVALID_METADATA = 105;
const ERR_INVALID_PATIENT = 106;
const ERR_AUTHORITY_NOT_SET = 107;
const ERR_INVALID_RECORD_ID = 108;
const ERR_INVALID_STATUS = 109;

interface Record {
  patient: string;
  recordHash: Uint8Array;
  metadata: string;
  timestamp: number;
  creator: string;
  status: boolean;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class RecordStorageMock {
  state: {
    nextRecordId: number;
    authorityContract: string | null;
    records: Map<number, Record>;
    recordsByHash: Map<string, number>;
    patientRecords: Map<string, number[]>;
    patientRegistry: Set<string>;
  } = {
    nextRecordId: 0,
    authorityContract: null,
    records: new Map(),
    recordsByHash: new Map(),
    patientRecords: new Map(),
    patientRegistry: new Set(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";

  reset() {
    this.state = {
      nextRecordId: 0,
      authorityContract: null,
      records: new Map(),
      recordsByHash: new Map(),
      patientRecords: new Map(),
      patientRegistry: new Set(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") return { ok: false, value: false };
    if (this.state.authorityContract !== null) return { ok: false, value: false };
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  addRecord(patient: string, recordHash: Uint8Array, metadata: string): Result<number> {
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_SET };
    if (patient === "SP000000000000000000002Q6VF78") return { ok: false, value: ERR_INVALID_PATIENT };
    if (recordHash.length === 0) return { ok: false, value: ERR_INVALID_HASH };
    if (metadata.length > 256) return { ok: false, value: ERR_INVALID_METADATA };
    if (!this.state.patientRegistry.has(patient)) return { ok: false, value: ERR_INVALID_PATIENT };
    const hashKey = Buffer.from(recordHash).toString("hex");
    if (this.state.recordsByHash.has(hashKey)) return { ok: false, value: ERR_RECORD_EXISTS };
    const patientRecords = this.state.patientRecords.get(patient) || [];
    if (patientRecords.length >= 100) return { ok: false, value: ERR_INVALID_RECORD_ID };

    const id = this.state.nextRecordId;
    this.state.records.set(id, { patient, recordHash, metadata, timestamp: this.blockHeight, creator: this.caller, status: true });
    this.state.recordsByHash.set(hashKey, id);
    this.state.patientRecords.set(patient, [...patientRecords, id]);
    this.state.nextRecordId++;
    return { ok: true, value: id };
  }

  updateRecordStatus(recordId: number, status: boolean): Result<boolean> {
    const record = this.state.records.get(recordId);
    if (!record) return { ok: false, value: ERR_RECORD_NOT_FOUND };
    if (record.creator !== this.caller && record.patient !== this.caller) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (record.status === status) return { ok: false, value: ERR_INVALID_STATUS };
    this.state.records.set(recordId, { ...record, status, timestamp: this.blockHeight });
    return { ok: true, value: true };
  }

  deleteRecord(recordId: number): Result<boolean> {
    const record = this.state.records.get(recordId);
    if (!record) return { ok: false, value: ERR_RECORD_NOT_FOUND };
    if (record.patient !== this.caller) return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.records.set(recordId, { ...record, status: false });
    return { ok: true, value: true };
  }

  getRecord(id: number): Record | null {
    return this.state.records.get(id) || null;
  }

  getRecordIdByHash(hash: Uint8Array): number | null {
    return this.state.recordsByHash.get(Buffer.from(hash).toString("hex")) || null;
  }

  getPatientRecords(patient: string): number[] {
    return this.state.patientRecords.get(patient) || [];
  }

  getRecordCount(): Result<number> {
    return { ok: true, value: this.state.nextRecordId };
  }
}

describe("RecordStorage", () => {
  let contract: RecordStorageMock;

  beforeEach(() => {
    contract = new RecordStorageMock();
    contract.reset();
  });

  it("rejects record with invalid patient", () => {
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(32).fill(1);
    const result = contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PATIENT);
  });

  it("rejects duplicate record hash", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(32).fill(1);
    contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    const result = contract.addRecord("ST2PATIENT", hash, "Blood Test");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_RECORD_EXISTS);
  });

  it("rejects record without authority contract", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    const hash = new Uint8Array(32).fill(1);
    const result = contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_SET);
  });

  it("rejects invalid hash", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(0);
    const result = contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_HASH);
  });

  it("updates record status successfully", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(32).fill(1);
    contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    const result = contract.updateRecordStatus(0, false);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const record = contract.getRecord(0);
    expect(record?.status).toBe(false);
  });

  it("rejects status update by unauthorized caller", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(32).fill(1);
    contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    contract.caller = "ST4FAKE";
    const result = contract.updateRecordStatus(0, false);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("deletes record successfully", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    contract.caller = "ST2PATIENT";
    const hash = new Uint8Array(32).fill(1);
    contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    const result = contract.deleteRecord(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const record = contract.getRecord(0);
    expect(record?.status).toBe(false);
  });

  it("rejects delete by non-patient", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash = new Uint8Array(32).fill(1);
    contract.addRecord("ST2PATIENT", hash, "MRI Scan");
    contract.caller = "ST4FAKE";
    const result = contract.deleteRecord(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("returns correct record count", () => {
    contract.state.patientRegistry.add("ST2PATIENT");
    contract.setAuthorityContract("ST3AUTH");
    const hash1 = new Uint8Array(32).fill(1);
    const hash2 = new Uint8Array(32).fill(2);
    contract.addRecord("ST2PATIENT", hash1, "MRI Scan");
    contract.addRecord("ST2PATIENT", hash2, "Blood Test");
    const result = contract.getRecordCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST3AUTH");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST3AUTH");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});