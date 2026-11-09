interface ColorFieldProps {
  id: string
  label: string
  value: string
  disabled?: boolean
  onChange: (color: string) => void
}

function toHexColor(color: string) {
  const rgb = color.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i)
  if (!rgb) return color
  return `#${rgb.slice(1).map((channel) => Number(channel).toString(16).padStart(2, '0')).join('')}`
}

export default function ColorField({ id, label, value, disabled = false, onChange }: ColorFieldProps) {
  return (
    <>
      <label className="field-label" htmlFor={id}>{label}</label>
      <div className="color-field">
        <input
          id={id}
          type="color"
          value={toHexColor(value)}
          disabled={disabled}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
        <span>{value.toUpperCase()}</span>
      </div>
    </>
  )
}