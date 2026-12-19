export const formatNumber = (n: number) => {
  const sign = n < 0 ? '-' : '';
  return sign + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

export const won = (n: number) => `${formatNumber(n)}원`;

export const ratioOf = (used: number, planned: number) => (planned > 0 ? used / planned : 0);
