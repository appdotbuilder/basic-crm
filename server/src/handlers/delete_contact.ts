import { db } from '../db';
import { contactsTable } from '../db/schema';
import { eq } from 'drizzle-orm';
import { type DeleteInput } from '../schema';

export const deleteContact = async (input: DeleteInput): Promise<boolean> => {
  try {
    const result = await db.delete(contactsTable)
      .where(eq(contactsTable.id, input.id))
      .execute();

    // result.rowCount indicates how many rows were affected
    // Returns true if a contact was deleted, false if no contact was found with that ID
    return (result.rowCount ?? 0) > 0;
  } catch (error) {
    console.error('Contact deletion failed:', error);
    throw error;
  }
};