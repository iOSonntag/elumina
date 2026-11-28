import {
  euroWitnessBody,
  realCatalogueBody,
} from '../src/shop/shop-answer-fixtures';

export type ShopAnswer =
  | { kind: 'answer'; status: number; body: unknown }
  | { kind: 'network-failure' };

export type ShopAnswers = {
  catalogue: ShopAnswer;
  currencyWitness: ShopAnswer;
};

export const realShopAnswers: ShopAnswers = {
  catalogue: { kind: 'answer', status: 200, body: realCatalogueBody },
  currencyWitness: { kind: 'answer', status: 200, body: euroWitnessBody },
};
