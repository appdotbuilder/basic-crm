import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { dealsTable, companiesTable, contactsTable } from '../db/schema';
import { type CreateDealInput } from '../schema';
import { createDeal } from '../handlers/create_deal';
import { eq } from 'drizzle-orm';

describe('createDeal', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  // Helper to create test company
  const createTestCompany = async () => {
    const companies = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();
    return companies[0];
  };

  // Helper to create test contact
  const createTestContact = async (companyId: number) => {
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '555-0123',
        company_id: companyId
      })
      .returning()
      .execute();
    return contacts[0];
  };

  it('should create a deal successfully', async () => {
    // Setup test data
    const company = await createTestCompany();
    const contact = await createTestContact(company.id);

    const testInput: CreateDealInput = {
      name: 'Big Software Deal',
      amount: 50000.00,
      stage: 'Proposal',
      company_id: company.id,
      contact_id: contact.id
    };

    const result = await createDeal(testInput);

    // Verify result structure
    expect(result.name).toEqual('Big Software Deal');
    expect(result.amount).toEqual(50000.00);
    expect(typeof result.amount).toEqual('number');
    expect(result.stage).toEqual('Proposal');
    expect(result.company_id).toEqual(company.id);
    expect(result.contact_id).toEqual(contact.id);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save deal to database correctly', async () => {
    // Setup test data
    const company = await createTestCompany();
    const contact = await createTestContact(company.id);

    const testInput: CreateDealInput = {
      name: 'Database Test Deal',
      amount: 25000.50,
      stage: 'Qualification',
      company_id: company.id,
      contact_id: contact.id
    };

    const result = await createDeal(testInput);

    // Query database to verify deal was saved
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, result.id))
      .execute();

    expect(deals).toHaveLength(1);
    const savedDeal = deals[0];
    expect(savedDeal.name).toEqual('Database Test Deal');
    expect(parseFloat(savedDeal.amount)).toEqual(25000.50);
    expect(savedDeal.stage).toEqual('Qualification');
    expect(savedDeal.company_id).toEqual(company.id);
    expect(savedDeal.contact_id).toEqual(contact.id);
    expect(savedDeal.created_at).toBeInstanceOf(Date);
    expect(savedDeal.updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when company does not exist', async () => {
    const testInput: CreateDealInput = {
      name: 'Invalid Deal',
      amount: 10000.00,
      stage: 'Prospecting',
      company_id: 99999, // Non-existent company ID
      contact_id: 1
    };

    await expect(createDeal(testInput)).rejects.toThrow(/company with id 99999 not found/i);
  });

  it('should throw error when contact does not exist', async () => {
    // Setup test company
    const company = await createTestCompany();

    const testInput: CreateDealInput = {
      name: 'Invalid Deal',
      amount: 10000.00,
      stage: 'Prospecting',
      company_id: company.id,
      contact_id: 99999 // Non-existent contact ID
    };

    await expect(createDeal(testInput)).rejects.toThrow(/contact with id 99999 not found/i);
  });

  it('should throw error when contact does not belong to specified company', async () => {
    // Setup test data with two companies
    const company1 = await createTestCompany();
    const company2 = await db.insert(companiesTable)
      .values({
        name: 'Another Company',
        industry: 'Finance',
        description: 'Another test company'
      })
      .returning()
      .execute();

    // Create contact belonging to company1
    const contact = await createTestContact(company1.id);

    // Try to create deal with contact from company1 but company_id pointing to company2
    const testInput: CreateDealInput = {
      name: 'Mismatched Deal',
      amount: 15000.00,
      stage: 'Won',
      company_id: company2[0].id,
      contact_id: contact.id
    };

    await expect(createDeal(testInput)).rejects.toThrow(
      /contact \d+ does not belong to company \d+/i
    );
  });

  it('should handle different deal stages correctly', async () => {
    // Setup test data
    const company = await createTestCompany();
    const contact = await createTestContact(company.id);

    const stages = ['Prospecting', 'Qualification', 'Proposal', 'Won', 'Lost'] as const;

    for (const stage of stages) {
      const testInput: CreateDealInput = {
        name: `${stage} Deal`,
        amount: 1000.00,
        stage: stage,
        company_id: company.id,
        contact_id: contact.id
      };

      const result = await createDeal(testInput);
      expect(result.stage).toEqual(stage);

      // Verify in database
      const deals = await db.select()
        .from(dealsTable)
        .where(eq(dealsTable.id, result.id))
        .execute();

      expect(deals[0].stage).toEqual(stage);
    }
  });

  it('should handle decimal amounts correctly', async () => {
    // Setup test data
    const company = await createTestCompany();
    const contact = await createTestContact(company.id);

    const testInput: CreateDealInput = {
      name: 'Decimal Deal',
      amount: 12345.67,
      stage: 'Proposal',
      company_id: company.id,
      contact_id: contact.id
    };

    const result = await createDeal(testInput);

    // Verify numeric precision is maintained
    expect(result.amount).toEqual(12345.67);
    expect(typeof result.amount).toEqual('number');

    // Verify in database with proper numeric conversion
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, result.id))
      .execute();

    expect(parseFloat(deals[0].amount)).toEqual(12345.67);
  });
});