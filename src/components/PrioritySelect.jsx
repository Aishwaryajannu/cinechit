/** Optional watch order: 1 is watched first. */
export default function PrioritySelect({ value, onChange }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">Watch order (optional)
      <select className="rounded-md border border-line bg-white px-3 py-2 text-base" value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
        <option value="">None</option>
        {Array.from({ length: 20 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
      </select>
    </label>
  );
}
