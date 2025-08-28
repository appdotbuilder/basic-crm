import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { getDeals } from '../handlers/get_deals';
import { type DealStage } from '../schema';

describe('getDeals', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no deals exist', async () => {
    const result = await getDeals();
    
    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should fetch all deals with proper field types', async () => {
    // Create prerequisite company
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create prerequisite contact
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

    // Create test deals
    const dealData = [
      {
        name: 'First Deal',
        amount: '25000.50', // String for numeric column
        stage: 'Prospecting' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      },
      {
        name: 'Second Deal',
        amount: '15750.25', // String for numeric column
        stage: 'Qualification' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      }
    ];

    await db.insert(dealsTable)
      .values(dealData)
      .execute();

    const result = await getDeals();

    // Verify we got all deals
    expect(result).toHaveLength(2);

    // Verify field types and values
    const firstDeal = result.find(d => d.name === 'First Deal');
    const secondDeal = result.find(d => d.name === 'Second Deal');

    expect(firstDeal).toBeDefined();
    expect(secondDeal).toBeDefined();

    // Test numeric conversion
    expect(typeof firstDeal!.amount).toBe('number');
    expect(firstDeal!.amount).toBe(25000.50);
    expect(typeof secondDeal!.amount).toBe('number');
    expect(secondDeal!.amount).toBe(15750.25);

    // Test other field types
    expect(typeof firstDeal!.id).toBe('number');
    expect(typeof firstDeal!.name).toBe('string');
    expect(typeof firstDeal!.stage).toBe('string');
    expect(typeof firstDeal!.company_id).toBe('number');
    expect(typeof firstDeal!.contact_id).toBe('number');
    expect(firstDeal!.created_at).toBeInstanceOf(Date);
    expect(firstDeal!.updated_at).toBeInstanceOf(Date);

    // Test enum values
    expect(firstDeal!.stage).toBe('Prospecting');
    expect(secondDeal!.stage).toBe('Qualification');

    // Test foreign key references
    expect(firstDeal!.company_id).toBe(company.id);
    expect(firstDeal!.contact_id).toBe(contact.id);
  });

  it('should fetch deals with different stages and amounts', async () => {
    // Create prerequisite company
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Multi-Deal Company',
        industry: 'Finance',
        description: null
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create prerequisite contact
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

    // Create deals with different stages
    const dealData = [
      {
        name: 'Prospecting Deal',
        amount: '10000.00',
        stage: 'Prospecting' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      },
      {
        name: 'Qualification Deal',
        amount: '20000.00',
        stage: 'Qualification' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      },
      {
        name: 'Proposal Deal',
        amount: '30000.00',
        stage: 'Proposal' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      },
      {
        name: 'Won Deal',
        amount: '50000.00',
        stage: 'Won' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      },
      {
        name: 'Lost Deal',
        amount: '40000.00',
        stage: 'Lost' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      }
    ];

    await db.insert(dealsTable)
      .values(dealData)
      .execute();

    const result = await getDeals();

    expect(result).toHaveLength(5);

    // Test all deal stages are represented
    const stages = result.map(deal => deal.stage);
    expect(stages).toContain('Prospecting');
    expect(stages).toContain('Qualification');
    expect(stages).toContain('Proposal');
    expect(stages).toContain('Won');
    expect(stages).toContain('Lost');

    // Test amounts are properly converted
    const amounts = result.map(deal => deal.amount);
    expect(amounts).toContain(10000);
    expect(amounts).toContain(20000);
    expect(amounts).toContain(30000);
    expect(amounts).toContain(40000);
    expect(amounts).toContain(50000);

    // Ensure all amounts are numbers
    result.forEach(deal => {
      expect(typeof deal.amount).toBe('number');
    });
  });

  it('should handle deals with decimal amounts correctly', async () => {
    // Create prerequisite company and contact
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Decimal Test Company',
        industry: 'Testing',
        description: 'For testing decimal amounts'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Test',
        last_name: 'User',
        email: 'test@example.com',
        phone: '555-0123',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create deal with precise decimal amount
    await db.insert(dealsTable)
      .values({
        name: 'Decimal Deal',
        amount: '12345.67', // String for numeric column
        stage: 'Won' as DealStage,
        company_id: company.id,
        contact_id: contact.id
      })
      .execute();

    const result = await getDeals();

    expect(result).toHaveLength(1);
    expect(result[0].amount).toBe(12345.67);
    expect(typeof result[0].amount).toBe('number');
    expect(result[0].name).toBe('Decimal Deal');
    expect(result[0].stage).toBe('Won');
  });
});