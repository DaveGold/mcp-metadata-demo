/**
 * How the BAG hits for one postcode + huisnummer relate to the address that was asked for.
 *
 * PDOK treats a missing huisletter/toevoeging as "any", so asking for 28 also returns 28A. When 28A
 * is the only hit, one result is not an exact match: number 28 itself is not in the register.
 */

import type { BagAddress } from '../clients/bag-client.js';

export interface AddressQuery {
  postcode: string;
  huisnummer: number;
  huisletter?: string;
  toevoeging?: string;
}

export type AddressMatch =
  | 'exact'
  | 'multiple_vbos'
  /** One hit, with a huisletter/toevoeging other than the one asked for. */
  | 'other_address_only'
  | 'not_found';

const same = (a: string | null | undefined, b: string | null | undefined) =>
  (a ?? '').toLowerCase() === (b ?? '').toLowerCase();

export function matchAddress(addresses: readonly BagAddress[], asked: AddressQuery): AddressMatch {
  if (addresses.length === 0) return 'not_found';
  if (addresses.length > 1) return 'multiple_vbos';
  const [only] = addresses;
  return same(only.houseLetter, asked.huisletter) && same(only.houseNumberAddition, asked.toevoeging)
    ? 'exact'
    : 'other_address_only';
}

/** The address as asked, for a response that has no register address to show. */
export function formatAsked(asked: AddressQuery): string {
  return `${asked.postcode} ${asked.huisnummer}${asked.huisletter ?? ''}${asked.toevoeging ? ' ' + asked.toevoeging : ''}`;
}
