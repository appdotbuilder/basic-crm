import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type GetByIdInput, type Company } from '../schema';
import { eq } from 'drizzle-orm';

export const getCompanyById = async (input: GetByIdInput): Promise<Company | null> => {
  try {
    const result = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, input.id))
      .execute();

    if (result.length === 0) {
      return null;
    }

    return result[0];
  } catch (error) {
    console.error('Failed to get company by id:', error);
    throw error;
  }
};