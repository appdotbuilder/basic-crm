import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type UpdateCompanyInput, type Company } from '../schema';
import { eq } from 'drizzle-orm';

export const updateCompany = async (input: UpdateCompanyInput): Promise<Company | null> => {
  try {
    const { id, ...updateData } = input;
    
    // Build update object with only provided fields
    const fieldsToUpdate: Partial<typeof companiesTable.$inferInsert> = {};
    
    if (updateData.name !== undefined) {
      fieldsToUpdate.name = updateData.name;
    }
    
    if (updateData.industry !== undefined) {
      fieldsToUpdate.industry = updateData.industry;
    }
    
    if (updateData.description !== undefined) {
      fieldsToUpdate.description = updateData.description;
    }
    
    // Always update the timestamp
    fieldsToUpdate.updated_at = new Date();
    
    // If no fields to update besides timestamp, just return null
    if (Object.keys(fieldsToUpdate).length === 1) {
      // Check if company exists
      const existing = await db.select()
        .from(companiesTable)
        .where(eq(companiesTable.id, id))
        .execute();
        
      return existing.length > 0 ? existing[0] : null;
    }
    
    // Perform the update
    const result = await db.update(companiesTable)
      .set(fieldsToUpdate)
      .where(eq(companiesTable.id, id))
      .returning()
      .execute();
    
    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Company update failed:', error);
    throw error;
  }
};