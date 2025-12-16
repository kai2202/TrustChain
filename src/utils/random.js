export const generateWallet = () =>
  '0x'
    .concat(
      Array(40)
        .fill(0)
        .map(() => Math.floor(Math.random() * 16).toString(16))
        .join('')
    )
    .toUpperCase();

export const generateKey = () =>
  Array(64)
    .fill(0)
    .map(() => Math.floor(Math.random() * 16).toString(16))
    .join('');

export const generateTxHash = () =>
  '0xTX_'.concat(
    Array(60)
      .fill(0)
      .map(() => Math.floor(Math.random() * 16).toString(16))
      .join('')
  );

export const generateHash = () => `hash_${Math.random().toString(36).substring(2, 10)}`;
