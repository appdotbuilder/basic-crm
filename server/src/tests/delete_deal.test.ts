import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { type DeleteInput } from '../schema';
import { deleteDeal } from '../handlers/delete_deal';
import { eq } from 'drizzle-orm';

describe('deleteDeal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  const createTestData = async () => {
    // Create a company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create a contact
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@test.com',
        phone: '123-456-7890',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create a deal
    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Test Deal',
        amount: '50000.00', // Convert to string for numeric column
        stage: 'Proposal',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    return {
      company,
      contact,
      deal: dealResult[0]
    };
  };

  it('should delete an existing deal and return true', async () => {
    const { deal } = await createTestData();

    const input: DeleteInput = {
      id: deal.id
    };

    const result = await deleteDeal(input);

    expect(result).toBe(true);

    // Verify the deal was actually deleted from the database
    const remainingDeals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, deal.id))
      .execute();

    expect(remainingDeals).toHaveLength(0);
  });

  it('should return false when trying to delete non-existent deal', async () => {
    const input: DeleteInput = {
      id: 99999 // Non-existent ID
    };

    const result = await deleteDeal(input);

    expect(result).toBe(false);
  });

  it('should not affect other deals when deleting a specific deal', async () => {
    const { company, contact } = await createTestData();

    // Create a second deal
    const secondDealResult = await db.insert(dealsTable)
      .values({
        name: 'Second Deal',
        amount: '75000.00',
        stage: 'Prospecting',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const secondDeal = secondDealResult[0];

    // Create a third deal
    const thirdDealResult = await db.insert(dealsTable)
      .values({
        name: 'Third Deal',
        amount: '25000.00',
        stage: 'Won',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const thirdDeal = thirdDealResult[0];

    // Delete the second deal
    const input: DeleteInput = {
      id: secondDeal.id
    };

    const result = await deleteDeal(input);

    expect(result).toBe(true);

    // Verify only the second deal was deleted
    const remainingDeals = await db.select()
      .from(dealsTable)
      .execute();

    expect(remainingDeals).toHaveLength(2);

    // Verify the correct deals remain
    const dealIds = remainingDeals.map(deal => deal.id).sort();
    const expectedIds = [thirdDeal.id].sort();
    
    // We know one deal was created in createTestData, so we expect 2 deals total
    expect(dealIds).toHaveLength(2);
    expect(dealIds).toContain(thirdDeal.id);
    expect(dealIds).not.toContain(secondDeal.id);
  });

  it('should handle database constraints correctly', async () => {
    // Test that deleting a deal doesn't violate any constraints
    // since deals reference companies and contacts, but nothing references deals
    const { deal } = await createTestData();

    const input: DeleteInput = {
      id: deal.id
    };

    // This should not throw an error
    const result = await deleteDeal(input);

    expect(result).toBe(true);

    // Verify the deal was deleted
    const remainingDeals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, deal.id))
      .execute();

    expect(remainingDeals).toHaveLength(0);
  });
});