import React from 'react';
import { PortalWorkspace } from '@medicore/ui';
export default function DoctorApp({ role = 'Doctor', onNavigate = () => { }, onLogout = () => { } }) {
  return <PortalWorkspace title="Doctor Clinical Workspace" role={role} description="Today's queue, patient review, consultation notes and care coordination." onNavigate={onNavigate} onLogout={onLogout} />;
}
