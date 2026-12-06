/** All money values are integer paise. GST is illustrative demo configuration. */
export const DEFAULT_GST_RATE_BPS = 500; // 5.00%
export const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
export const fromPaise = (paise) => Number((Number(paise || 0) / 100).toFixed(2));

export function calculateInvoice({ lines = [], gstRateBps = DEFAULT_GST_RATE_BPS } = {}) {
  const normalized = lines.map((line) => {
    const quantity = Math.max(0, Math.trunc(Number(line.quantity || 0)));
    const unitPricePaise = Math.max(0, Math.trunc(Number(line.unitPricePaise ?? toPaise(line.unitPrice || 0))));
    const taxablePaise = quantity * unitPricePaise;
    const lineRateBps = Math.max(0, Math.trunc(Number(line.gstRateBps ?? gstRateBps)));
    const taxPaise = Math.round((taxablePaise * lineRateBps) / 10000);
    return { ...line, quantity, unitPricePaise, taxablePaise, gstRateBps: lineRateBps, taxPaise, totalPaise: taxablePaise + taxPaise };
  });
  const taxablePaise = normalized.reduce((sum, line) => sum + line.taxablePaise, 0);
  const taxPaise = normalized.reduce((sum, line) => sum + line.taxPaise, 0);
  const cgstPaise = Math.floor(taxPaise / 2);
  const sgstPaise = taxPaise - cgstPaise;
  return { lines: normalized, taxablePaise, taxPaise, cgstPaise, sgstPaise, totalPaise: taxablePaise + taxPaise,
    taxableAmount: fromPaise(taxablePaise), taxAmount: fromPaise(taxPaise), cgst: fromPaise(cgstPaise), sgst: fromPaise(sgstPaise), totalAmount: fromPaise(taxablePaise + taxPaise) };
}

export function invoiceBalance(invoice) {
  const total = Number(invoice.totalPaise ?? toPaise(invoice.totalAmount ?? invoice.amount ?? 0));
  const patientPaid = Number(invoice.patientPaidPaise || 0);
  const insurerAllocated = Number(invoice.insurerApprovedPaise || 0);
  const advanceApplied = Number(invoice.advanceAppliedPaise || 0);
  const creditNotes = Number(invoice.creditNotesPaise || 0);
  return Math.max(0, total - patientPaid - insurerAllocated - advanceApplied - creditNotes);
}

export function invoiceOutstanding(invoice) {
  const total = Number(invoice.totalPaise ?? toPaise(invoice.totalAmount ?? invoice.amount ?? 0));
  return Math.max(0, total - Number(invoice.patientPaidPaise || 0) - Number(invoice.insurerSettledPaise || 0) - Number(invoice.advanceAppliedPaise || 0) - Number(invoice.creditNotesPaise || 0));
}

export function reconcileInvoice(invoice) {
  const patientBalancePaise = invoiceBalance(invoice);
  const outstandingPaise = invoiceOutstanding(invoice);
  return { ...invoice, patientBalancePaise, patientBalanceAmount: fromPaise(patientBalancePaise), outstandingPaise, outstandingAmount: fromPaise(outstandingPaise),
    status: outstandingPaise === 0 ? 'Paid' : (outstandingPaise < Number(invoice.totalPaise ?? toPaise(invoice.totalAmount ?? invoice.amount ?? 0)) ? 'Partially paid' : 'Pending') };
}

export function createLedgerEntry({ id, direction, amountPaise, sourceType, sourceId, patientId = null, vendorId = null, employeeId = null, department = 'General', description, at = new Date().toISOString() }) {
  if (!['income', 'expense', 'settlement'].includes(direction)) throw new Error('Ledger direction must be income, expense or settlement.');
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Ledger amount must be a positive integer number of paise.');
  if (!sourceType || !sourceId) throw new Error('Ledger entry must reference its source record.');
  if (!patientId && !vendorId && !employeeId) throw new Error('Ledger entry must link to a patient, vendor or employee.');
  return { id, direction, amountPaise, sourceType, sourceId, patientId, vendorId, employeeId, department, description, at, status: 'posted' };
}

export function postPatientPayment(data, { invoiceId, amountPaise, method = 'Cash', reference = 'DEMO-PAYMENT' }) {
  const invoice = data.bills.find((item) => item.id === invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) throw new Error('Enter a valid payment amount.');
  const balance = invoiceBalance(invoice);
  if (amountPaise > balance) throw new Error('Payment cannot exceed the outstanding invoice balance.');
  const payment = { id: `PAY-${Date.now()}`, invoiceId, patientId: invoice.patientId, amountPaise, method, reference, status: 'Settled (simulation)', at: new Date().toISOString() };
  invoice.patientPaidPaise = Number(invoice.patientPaidPaise || 0) + amountPaise;
  data.payments ||= []; data.ledgerEntries ||= [];
  data.payments.unshift(payment); data.cashBook ||= []; data.cashBook.unshift({ id: `CB-${payment.id}`, direction: 'Receipt', amountPaise, sourceType: 'patient-payment', sourceId: payment.id, method, description: `Patient receipt · ${invoice.id}`, at: payment.at });
  data.ledgerEntries.unshift(createLedgerEntry({ id: `LED-${payment.id}`, direction: 'settlement', amountPaise, sourceType: 'patient-payment', sourceId: payment.id, patientId: invoice.patientId, department: invoice.department || 'OPD', description: `Patient payment for ${invoice.id}` }));
  data.eventLog ||= []; data.eventLog.unshift({ id: `AUD-${Date.now()}`, entityType: 'invoice', entityId: invoice.id, patientId: invoice.patientId, action: 'patient-payment', actor: 'Patient / Cashier (demo)', at: new Date().toISOString(), oldValue: { patientPaidPaise: invoice.patientPaidPaise - amountPaise }, newValue: { patientPaidPaise: invoice.patientPaidPaise } });
  Object.assign(invoice, reconcileInvoice(invoice));
  return payment;
}

export function createInsuranceClaim(data, { invoiceId, requestedPaise, approvedPaise = 0, provider = 'Demo insurer', preauthId = null }) {
  const invoice = data.bills.find((item) => item.id === invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (!Number.isSafeInteger(requestedPaise) || requestedPaise <= 0 || requestedPaise > invoiceBalance(invoice)) throw new Error('Claim amount must be positive and cannot exceed the remaining invoice balance.');
  const preauth = preauthId ? (data.insurancePreauths || []).find(x => x.id === preauthId) : null;
  if (preauthId && (!preauth || !['Approved','Partially approved'].includes(preauth.status) || preauth.patientId !== invoice.patientId)) throw new Error('Claim must reference an approved pre-authorisation for the same patient.');
  if (preauth && (requestedPaise > preauth.requestedPaise || Number(approvedPaise) > preauth.approvedPaise)) throw new Error('Claim amounts exceed the linked pre-authorisation.');
  if (!Number.isSafeInteger(approvedPaise) || approvedPaise < 0 || approvedPaise > requestedPaise || approvedPaise > invoiceBalance(invoice)) throw new Error('Approved amount must be within the requested amount and invoice balance.');
  if (data.claims?.some((item) => item.invoiceId === invoiceId && !['Rejected', 'Cancelled'].includes(item.status))) throw new Error('An active insurance claim already exists for this invoice.');
  const claim = { id: `CLM-${Date.now()}`, invoiceId, preauthId, patientId: invoice.patientId, provider, requestedPaise, approvedPaise, settledPaise: 0, patientResponsibilityPaise: Math.max(0, invoiceBalance(invoice) - approvedPaise), status: approvedPaise ? 'Approved' : 'Submitted', submittedAt: new Date().toISOString() };
  invoice.insurerApprovedPaise = Number(invoice.insurerApprovedPaise || 0) + approvedPaise;
  invoice.patientResponsibilityPaise = claim.patientResponsibilityPaise;
  data.claims ||= []; data.claims.unshift(claim);
  data.journeyEvents ||= []; data.journeyEvents.unshift({ id: `JRN-${Date.now()}`, patientId: invoice.patientId, visitId: invoice.visitId || null, stepId: 'claim', step: 'Insurance claim submitted', actor: 'Insurance Desk (demo)', at: `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}-${String(new Date().getDate()).padStart(2,'0')}`, note: 'Claim created in demo workflow', recordId: claim.id });
  Object.assign(invoice, reconcileInvoice(invoice));
  data.eventLog ||= []; data.eventLog.unshift({ id: `AUD-${Date.now()}`, entityType: 'insurance-claim', entityId: claim.id, patientId: invoice.patientId, action: 'created', actor: 'Insurance Desk (demo)', at: new Date().toISOString(), oldValue: null, newValue: claim });
  return claim;
}

export function settleInsuranceClaim(data, claimId, amountPaise) {
  const claim = data.claims.find((item) => item.id === claimId);
  if (!claim) throw new Error('Insurance claim not found.');
  if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > claim.approvedPaise - claim.settledPaise) throw new Error('Settlement must be within the approved outstanding claim.');
  const invoice = data.bills.find((item) => item.id === claim.invoiceId);
  if (!invoice) throw new Error('The claim invoice no longer exists.');
  claim.settledPaise += amountPaise;
  invoice.insurerSettledPaise = Number(invoice.insurerSettledPaise || 0) + amountPaise;
  data.ledgerEntries ||= [];
  data.cashBook ||= []; data.cashBook.unshift({ id: `CB-${Date.now()}`, direction: 'Receipt', amountPaise, sourceType: 'insurance-settlement', sourceId: claim.id, method: 'Insurer bank transfer (simulated)', description: `Insurer receipt · ${claim.invoiceId}`, at: new Date().toISOString() });
  data.ledgerEntries.unshift(createLedgerEntry({ id: `LED-${Date.now()}`, direction: 'settlement', amountPaise, sourceType: 'insurance-settlement', sourceId: claim.id, patientId: invoice.patientId, department: invoice.department || 'IPD', description: `Insurer settlement for ${invoice.id}` }));
  claim.status = claim.settledPaise === claim.approvedPaise ? 'Settled' : 'Partially settled';
  data.eventLog ||= []; data.eventLog.unshift({ id: `AUD-${Date.now()}`, entityType: 'insurance-claim', entityId: claim.id, patientId: invoice.patientId, action: 'settled', actor: 'Accounts (demo)', at: new Date().toISOString(), oldValue: { settledPaise: claim.settledPaise - amountPaise }, newValue: { settledPaise: claim.settledPaise } });
  Object.assign(invoice, reconcileInvoice(invoice));
  return claim;
}
