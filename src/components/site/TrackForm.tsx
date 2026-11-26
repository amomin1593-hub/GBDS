export function TrackForm({ className = "", defaultValue = "" }: { className?: string; defaultValue?: string }) {
  return (
    <form action="/track" method="get" className={`flex gap-2 ${className}`}>
      <label htmlFor="ref" className="sr-only">Reference code</label>
      <input
        id="ref"
        name="ref"
        required
        defaultValue={defaultValue}
        placeholder="7F3A92C1"
        autoComplete="off"
        spellCheck={false}
        maxLength={12}
        className="input uppercase tabular tracking-wider"
      />
      <button className="btn btn-dark shrink-0" type="submit">Check status</button>
    </form>
  );
}
