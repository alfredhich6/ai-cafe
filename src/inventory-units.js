export function recipeEntryUnit(baseUnit) {
  switch (String(baseUnit || '').toUpperCase()) {
    case 'KG':
    case 'G': return 'g';
    case 'L':
    case 'ML': return 'ml';
    case 'EACH': return 'each';
    default: return baseUnit || 'unit';
  }
}

export function isPositiveDecimalQuantity(value) {
  const raw = String(value ?? '').trim();
  return /^\d+(?:\.\d+)?$/.test(raw) && /[1-9]/.test(raw);
}

// Convert g -> kg and ml -> L using decimal-string arithmetic. Recipe quantities
// are business data: do not round them through JavaScript's binary floating point.
export function recipeQuantityToStockUnit(quantity, baseUnit) {
  const unit = String(baseUnit || '').toUpperCase();
  const raw = String(quantity ?? '').trim();
  if (!isPositiveDecimalQuantity(raw)) return '';
  if (unit !== 'KG' && unit !== 'L') return raw;

  const [whole, fraction = ''] = raw.split('.');
  const digits = whole + fraction;
  const decimalPosition = whole.length - 3;
  let shifted;
  if (decimalPosition <= 0) {
    shifted = '0.' + '0'.repeat(-decimalPosition) + digits;
  } else if (decimalPosition >= digits.length) {
    shifted = digits + '0'.repeat(decimalPosition - digits.length);
  } else {
    shifted = digits.slice(0, decimalPosition) + '.' + digits.slice(decimalPosition);
  }

  const [integerPart, fractionalPart = ''] = shifted.split('.');
  const integer = integerPart.replace(/^0+(?=\d)/, '') || '0';
  const fractionClean = fractionalPart.replace(/0+$/, '');
  return fractionClean ? integer + '.' + fractionClean : integer;
}
