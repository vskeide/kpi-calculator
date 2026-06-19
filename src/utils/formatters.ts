const PCT_FMT = new Intl.NumberFormat('nb-NO', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

const PCT_FMT_NOSIGN = new Intl.NumberFormat('nb-NO', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const NOK_FMT = new Intl.NumberFormat('nb-NO', {
  style: 'currency',
  currency: 'NOK',
  maximumFractionDigits: 0,
});

const NUM_FMT = new Intl.NumberFormat('nb-NO', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function fmtPct(value: number, sign = true): string {
  return sign ? PCT_FMT.format(value) : PCT_FMT_NOSIGN.format(value);
}

export function fmtPctPts(value: number): string {
  return PCT_FMT.format(value);
}

export function fmtNok(value: number): string {
  return NOK_FMT.format(value);
}

export function fmtNum(value: number, decimals = 1): string {
  return new Intl.NumberFormat('nb-NO', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function fmtIndex(value: number): string {
  return NUM_FMT.format(value);
}
