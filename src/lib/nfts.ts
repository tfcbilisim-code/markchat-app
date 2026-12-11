/** Jetons charged for creating an NFT; the same amount is charged by the create_nft database function. */
export const NFT_CREATE_PRICE = 1000;
export const NFT_MAX_PRICE = 100_000;

/** Why an NFT cannot be created, or null when it can. The database enforces the same rules. */
export function nftCreateProblem(name: string, hasImage: boolean, balance: number): string | null {
  const length = name.trim().length;
  if (length < 2 || length > 40) return "NFT adı 2-40 karakter olmalı";
  if (!hasImage) return "Bir görsel seç";
  if (balance < NFT_CREATE_PRICE) return `NFT oluşturmak için ${NFT_CREATE_PRICE} jeton gerekli`;
  return null;
}

/** Why a sale price is not accepted, or null when it is. */
export function nftPriceProblem(price: number): string | null {
  if (!Number.isInteger(price) || price < 1 || price > NFT_MAX_PRICE) return "Fiyat 1 ile 100.000 jeton arasında olmalı";
  return null;
}

/** Why I cannot buy an NFT, or null when I can. */
export function nftBuyProblem(price: number | null, ownerId: string, meId: string, balance: number): string | null {
  if (ownerId === meId) return "Bu NFT zaten senin";
  if (price === null) return "Bu NFT satışta değil";
  if (balance < price) return `${price - balance} jeton daha gerekli`;
  return null;
}
