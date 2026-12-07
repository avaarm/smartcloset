/**
 * A signed-in save hands back the new row's id, and it is the id that was inserted, so a rating made on the Add
 * form is attached to exactly that item and not to whichever recent item happens to share its name.
 */
const mockInserted: any[] = [];
let mockInsertErrors: any[] = [];

jest.mock('../../src/config/supabase', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) },
    from: () => ({
      insert: async (p: any) => {
        mockInserted.push(p);
        return { error: mockInsertErrors.shift() ?? null };
      },
    }),
  },
}));

import { saveClothingItem } from '../../src/services/storage';
import type { ClothingItem } from '../../src/types';

const item: ClothingItem = {
  id: '', name: 'Tee', category: 'tops', color: 'red', season: [], size: 'M', dateAdded: '2026-01-01', isWishlist: false,
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

beforeEach(() => {
  mockInserted.length = 0;
  mockInsertErrors = [];
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('returns the id it inserted', async () => {
  const id = await saveClothingItem(item);
  expect(id).toMatch(UUID);
  expect(mockInserted).toHaveLength(1);
  expect(mockInserted[0].id).toBe(id);
});

it('gives two saves of the same piece two different ids', async () => {
  const first = await saveClothingItem(item);
  const second = await saveClothingItem(item);
  expect(first).not.toBe(second);
});

it('keeps the same id when it saves again without a column the database does not have', async () => {
  mockInsertErrors = [{ code: 'PGRST204', message: "Could not find the 'size' column of 'clothing_items' in the schema cache" }];
  const id = await saveClothingItem(item);
  expect(mockInserted.map(p => p.id)).toEqual([id, id]);
  expect(mockInserted[1]).not.toHaveProperty('size');
});

it('throws, and returns no id, when the save fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockInsertErrors = [{ code: '42501', message: 'permission denied' }];
  await expect(saveClothingItem(item)).rejects.toEqual(expect.objectContaining({ code: '42501' }));
});
