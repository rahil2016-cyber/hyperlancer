export function formatIndiaSalary(job) {
  const s = job?.salary;
  if (!s || (s.min == null && s.max == null)) return 'CTC not listed';
  const min = s.min != null ? Number(s.min) : null;
  const max = s.max != null ? Number(s.max) : null;
  if (min != null && max != null) {
    return `₹${min.toLocaleString('en-IN')} – ₹${max.toLocaleString('en-IN')} LPA`;
  }
  if (min != null) return `From ₹${min.toLocaleString('en-IN')} LPA`;
  if (max != null) return `Up to ₹${max.toLocaleString('en-IN')} LPA`;
  return 'CTC not listed';
}
