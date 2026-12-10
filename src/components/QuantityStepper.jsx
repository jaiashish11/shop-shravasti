export default function QuantityStepper({ value, onIncrease, onDecrease, label = 'item' }) {
  return (
    <div className="stepper" role="group" aria-label={`Quantity for ${label}`}>
      <button
        type="button"
        className="stepper__btn"
        onClick={onDecrease}
        aria-label={`Decrease quantity of ${label}`}
      >
        −
      </button>
      <span className="stepper__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="stepper__btn"
        onClick={onIncrease}
        aria-label={`Increase quantity of ${label}`}
      >
        +
      </button>
    </div>
  );
}
