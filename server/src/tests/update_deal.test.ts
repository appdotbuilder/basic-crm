import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { type UpdateDealInput } from '../schema';
import { updateDeal } from '../handlers/update_deal';
import { eq } from 'drizzle-orm';

describe('updateDeal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let testCompanyId: number;
  let testContactId: number;
  let testDealId: number;
  let secondCompanyId: number;
  let secondContactId: number;

  beforeEach(async () => {
    // Create test company
    const company = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();
    testCompanyId = company[0].id;

    // Create second company for cross-validation tests
    const secondCompany = await db.insert(companiesTable)
      .values({
        name: 'Second Company',
        industry: 'Finance',
        description: 'Another test company'
      })
      .returning()
      .execute();
    secondCompanyId = secondCompany[0].id;

    // Create test contact for first company
    const contact = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@test.com',
        phone: '123-456-7890',
        company_id: testCompanyId
      })
      .returning()
      .execute();
    testContactId = contact[0].id;

    // Create contact for second company
    const secondContact = await db.insert(contactsTable)
      .values({
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane@test.com',
        phone: '098-765-4321',
        company_id: secondCompanyId
      })
      .returning()
      .execute();
    secondContactId = secondContact[0].id;

    // Create test deal
    const deal = await db.insert(dealsTable)
      .values({
        name: 'Test Deal',
        amount: '10000.00',
        stage: 'Prospecting',
        company_id: testCompanyId,
        contact_id: testContactId
      })
      .returning()
      .execute();
    testDealId = deal[0].id;
  });

  it('should update deal name', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      name: 'Updated Deal Name'
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('Updated Deal Name');
    expect(result!.amount).toEqual(10000.00);
    expect(result!.stage).toEqual('Prospecting');
    expect(result!.company_id).toEqual(testCompanyId);
    expect(result!.contact_id).toEqual(testContactId);
    expect(result!.updated_at).toBeInstanceOf(Date);

    // Verify in database
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    expect(deals).toHaveLength(1);
    expect(deals[0].name).toEqual('Updated Deal Name');
  });

  it('should update deal amount with proper numeric conversion', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      amount: 25000.50
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.amount).toEqual(25000.50);
    expect(typeof result!.amount).toEqual('number');

    // Verify in database
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    expect(deals).toHaveLength(1);
    expect(parseFloat(deals[0].amount)).toEqual(25000.50);
  });

  it('should update deal stage', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      stage: 'Won'
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.stage).toEqual('Won');

    // Verify in database
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    expect(deals).toHaveLength(1);
    expect(deals[0].stage).toEqual('Won');
  });

  it('should update multiple fields simultaneously', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      name: 'Multi-Update Deal',
      amount: 15000.75,
      stage: 'Qualification'
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('Multi-Update Deal');
    expect(result!.amount).toEqual(15000.75);
    expect(result!.stage).toEqual('Qualification');
    expect(result!.updated_at).toBeInstanceOf(Date);

    // Verify in database
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    expect(deals).toHaveLength(1);
    expect(deals[0].name).toEqual('Multi-Update Deal');
    expect(parseFloat(deals[0].amount)).toEqual(15000.75);
    expect(deals[0].stage).toEqual('Qualification');
  });

  it('should update both company_id and contact_id when they match', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      company_id: secondCompanyId,
      contact_id: secondContactId
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.company_id).toEqual(secondCompanyId);
    expect(result!.contact_id).toEqual(secondContactId);

    // Verify in database
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    expect(deals).toHaveLength(1);
    expect(deals[0].company_id).toEqual(secondCompanyId);
    expect(deals[0].contact_id).toEqual(secondContactId);
  });

  it('should return null for non-existent deal', async () => {
    const input: UpdateDealInput = {
      id: 99999,
      name: 'Non-existent Deal'
    };

    const result = await updateDeal(input);

    expect(result).toBeNull();
  });

  it('should throw error when updating with non-existent company', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      company_id: 99999
    };

    await expect(updateDeal(input)).rejects.toThrow(/company not found/i);
  });

  it('should throw error when updating with non-existent contact', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      contact_id: 99999
    };

    await expect(updateDeal(input)).rejects.toThrow(/contact not found/i);
  });

  it('should throw error when contact does not belong to specified company', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      company_id: secondCompanyId,
      contact_id: testContactId // testContactId belongs to testCompanyId, not secondCompanyId
    };

    await expect(updateDeal(input)).rejects.toThrow(/contact does not belong to the specified company/i);
  });

  it('should throw error when updating company but existing contact does not belong to new company', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      company_id: secondCompanyId // Change company but keep existing contact
    };

    await expect(updateDeal(input)).rejects.toThrow(/existing contact does not belong to the new company/i);
  });

  it('should throw error when updating contact that does not belong to existing company', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      contact_id: secondContactId // secondContactId belongs to secondCompanyId, not testCompanyId
    };

    await expect(updateDeal(input)).rejects.toThrow(/contact does not belong to the deal/i);
  });

  it('should update updated_at timestamp', async () => {
    // Get original timestamp
    const originalDeal = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, testDealId))
      .execute();

    const originalTimestamp = originalDeal[0].updated_at;

    // Wait a moment to ensure timestamp difference
    await new Promise(resolve => setTimeout(resolve, 10));

    const input: UpdateDealInput = {
      id: testDealId,
      name: 'Timestamp Update Test'
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.updated_at).toBeInstanceOf(Date);
    expect(result!.updated_at.getTime()).toBeGreaterThan(originalTimestamp.getTime());
  });

  it('should preserve unchanged fields when updating specific fields', async () => {
    const input: UpdateDealInput = {
      id: testDealId,
      name: 'Only Name Updated'
    };

    const result = await updateDeal(input);

    expect(result).not.toBeNull();
    expect(result!.name).toEqual('Only Name Updated');
    // These should remain unchanged
    expect(result!.amount).toEqual(10000.00);
    expect(result!.stage).toEqual('Prospecting');
    expect(result!.company_id).toEqual(testCompanyId);
    expect(result!.contact_id).toEqual(testContactId);
  });
});