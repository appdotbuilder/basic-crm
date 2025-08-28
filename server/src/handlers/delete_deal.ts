import { db } from '../db';
import { dealsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type DeleteInput } from '../schema';

export const deleteDeal = async (input: DeleteInput): Promise<boolean> => {
  try {
    // Delete the deal with the given ID
    const result = await db.delete(dealsTable)
      .where(eq(dealsTable.id, input.id))
      .execute();

    // Return true if a row was deleted, false if no deal was found
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Deal deletion failed:', error);
    throw error;
  }
};