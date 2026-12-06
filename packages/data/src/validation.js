const PHONE_PATTERN = /^[6-9]\d{9}$/;

export function validatePatientInput(patient) {
  if (patient.age === '' || patient.age === null || patient.age === undefined) throw new Error('Age is required.');
  const age = Number(patient.age);
  if (!Number.isInteger(age) || age < 0 || age > 120) throw new Error('Age must be a whole number between 0 and 120 years.');
  if (!PHONE_PATTERN.test(String(patient.phone || '').trim())) throw new Error('Enter a valid 10-digit Indian mobile number.');
  if (!String(patient.name || '').trim()) throw new Error('Patient name is required.');
  return true;
}

export function validateAppointmentInput(appointment, appointments = [], editingId = null, now = new Date()) {
  if (!appointment.patientId) throw new Error('Select a registered patient.');
  if (!appointment.doctor) throw new Error('Select a doctor.');
  if (!appointment.date || !appointment.time) throw new Error('Choose an appointment date and time.');
  const date = new Date(`${appointment.date}T${appointment.time}:00`);
  if (Number.isNaN(date.getTime())) throw new Error('Enter a valid appointment date and time.');
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const appointmentDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (appointmentDay < today) throw new Error('Past appointment dates are not allowed.');
  if (appointmentDay.getTime() === today.getTime() && date.getTime() < now.getTime()) throw new Error('Past appointment times are not allowed.');
  const duplicate = appointments.find((item) => item.id !== editingId && item.status !== 'Cancelled' && item.date === appointment.date && item.time === appointment.time && (item.doctor === appointment.doctor || item.patientId === appointment.patientId));
  if (duplicate) throw new Error('This patient or doctor already has an appointment at that date and time.');
  return true;
}
