import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type DeleteInput } from '../schema';
import { eq } from 'drizzle-orm';

export const deleteCompany = async (input: DeleteInput): Promise<boolean> => {
  try {
    // Delete company by ID
    const result = await db.delete(companiesTable)
      .where(eq(companiesTable.id, input.id))
      .returning()
      .execute();

    // Return true if a company was deleted, false if not found
    return result.length > 0;
  } catch (error) {
    console.error('Company deletion failed:', error);
    throw error;
  }
};