import { db } from '../db';
import { dealsTable } from '../db/schema';
import { type GetByIdInput, type Deal } from '../schema';
import { eq } from 'drizzle-orm';

export const getDealById = async (input: GetByIdInput): Promise<Deal | null> => {
  try {
    const results = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, input.id))
      .execute();

    if (results.length === 0) {
      return null;
    }

    const deal = results[0];
    
    // Convert numeric field back to number for the API response
    return {
      ...deal,
      amount: parseFloat(deal.amount)
    };
  } catch (error) {
    console.error('Failed to get deal by ID:', error);
    throw error;
  }
};