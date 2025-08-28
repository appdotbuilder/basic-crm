import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { type GetByIdInput } from '../schema';
import { getDealById } from '../handlers/get_deal_by_id';
import { eq } from 'drizzle-orm';

describe('getDealById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should get a deal by id', async () => {
    // Create prerequisite data: company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A tech company'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create contact
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john@test.com',
        phone: '555-0123',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create deal
    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Test Deal',
        amount: '25000.50', // Insert as string for numeric column
        stage: 'Qualification',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const createdDeal = dealResult[0];

    // Test the handler
    const input: GetByIdInput = {
      id: createdDeal.id
    };

    const result = await getDealById(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdDeal.id);
    expect(result!.name).toEqual('Test Deal');
    expect(result!.amount).toEqual(25000.50); // Should be converted to number
    expect(typeof result!.amount).toEqual('number');
    expect(result!.stage).toEqual('Qualification');
    expect(result!.company_id).toEqual(company.id);
    expect(result!.contact_id).toEqual(contact.id);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null for non-existent deal', async () => {
    const input: GetByIdInput = {
      id: 999999 // Non-existent ID
    };

    const result = await getDealById(input);

    expect(result).toBeNull();
  });

  it('should handle zero amount correctly', async () => {
    // Create prerequisite data
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Zero Deal Company',
        industry: 'Test',
        description: null
      })
      .returning()
      .execute();

    const company = companyResult[0];

    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Jane',
        last_name: 'Smith',
        email: null,
        phone: null,
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create deal with zero amount
    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Zero Amount Deal',
        amount: '0.00', // Zero amount as string
        stage: 'Prospecting',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const createdDeal = dealResult[0];

    const input: GetByIdInput = {
      id: createdDeal.id
    };

    const result = await getDealById(input);

    expect(result).not.toBeNull();
    expect(result!.amount).toEqual(0);
    expect(typeof result!.amount).toEqual('number');
    expect(result!.stage).toEqual('Prospecting');
  });

  it('should handle large monetary amounts correctly', async () => {
    // Create prerequisite data
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Big Deal Company',
        industry: 'Enterprise',
        description: 'Enterprise deals'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Executive',
        last_name: 'Director',
        email: 'exec@bigdeal.com',
        phone: '555-9999',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create deal with large amount
    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Enterprise Deal',
        amount: '9999999.99', // Large amount as string
        stage: 'Won',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const createdDeal = dealResult[0];

    const input: GetByIdInput = {
      id: createdDeal.id
    };

    const result = await getDealById(input);

    expect(result).not.toBeNull();
    expect(result!.amount).toEqual(9999999.99);
    expect(typeof result!.amount).toEqual('number');
    expect(result!.name).toEqual('Enterprise Deal');
    expect(result!.stage).toEqual('Won');
  });

  it('should verify deal was actually saved to database', async () => {
    // Create prerequisite data
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Verification Company',
        industry: 'Testing'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Test',
        last_name: 'User',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Verification Deal',
        amount: '1234.56',
        stage: 'Proposal',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const createdDeal = dealResult[0];

    // Verify using handler
    const result = await getDealById({ id: createdDeal.id });

    // Verify by direct database query
    const directQuery = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, createdDeal.id))
      .execute();

    expect(directQuery).toHaveLength(1);
    expect(result).not.toBeNull();
    expect(result!.id).toEqual(directQuery[0].id);
    expect(result!.name).toEqual(directQuery[0].name);
    expect(parseFloat(directQuery[0].amount)).toEqual(result!.amount);
  });
});