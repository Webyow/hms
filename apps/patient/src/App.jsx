import React from 'react';
import { PortalWorkspace } from '@medicore/ui';
export default function PatientApp({ role = 'Patient', onNavigate = () => { }, onLogout = () => { } }) {
  return <PortalWorkspace title="Patient Care Portal" role={role} description="Appointments, QR queue token, prescriptions, reports, bills and profile." onNavigate={onNavigate} onLogout={onLogout} />;
}
