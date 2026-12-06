import React from 'react';
import { PortalWorkspace } from '@medicore/ui';
export default function NurseApp({ role = 'Nurse', onNavigate = () => { }, onLogout = () => { } }) {
  return <PortalWorkspace title="Nurse Station" role={role} description="Ward overview, bed status, observations, medication rounds and handover." onNavigate={onNavigate} onLogout={onLogout} />;
}
