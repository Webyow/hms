import React from 'react';
import { PortalWorkspace } from '@medicore/ui';
export default function StaffApp({ role = 'Hospital Staff', onNavigate = () => { }, onLogout = () => { } }) {
  return <PortalWorkspace title="Hospital Staff Workspace" role={role} description="Role-focused work queues for reception, laboratory, radiology, pharmacy and operations." onNavigate={onNavigate} onLogout={onLogout} />;
}
