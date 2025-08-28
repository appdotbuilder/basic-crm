import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type CreateCompanyInput } from '../schema';
import { getCompanies } from '../handlers/get_companies';

// Test company data
const testCompany1: CreateCompanyInput = {
  name: 'Tech Corp',
  industry: 'Technology',
  description: 'A technology company'
};

const testCompany2: CreateCompanyInput = {
  name: 'Finance Solutions',
  industry: 'Finance',
  description: 'Financial services provider'
};

const testCompany3: CreateCompanyInput = {
  name: 'Basic Company',
  industry: null,
  description: null
};

describe('getCompanies', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no companies exist', async () => {
    const result = await getCompanies();
    
    expect(result).toEqual([]);
    expect(Array.isArray(result)).toBe(true);
  });

  it('should return single company', async () => {
    // Create test company
    await db.insert(companiesTable)
      .values({
        name: testCompany1.name,
        industry: testCompany1.industry,
        description: testCompany1.description
      })
      .execute();

    const result = await getCompanies();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Tech Corp');
    expect(result[0].industry).toEqual('Technology');
    expect(result[0].description).toEqual('A technology company');
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return multiple companies', async () => {
    // Create multiple test companies
    await db.insert(companiesTable)
      .values([
        {
          name: testCompany1.name,
          industry: testCompany1.industry,
          description: testCompany1.description
        },
        {
          name: testCompany2.name,
          industry: testCompany2.industry,
          description: testCompany2.description
        }
      ])
      .execute();

    const result = await getCompanies();

    expect(result).toHaveLength(2);
    
    // Check first company
    const techCorp = result.find(c => c.name === 'Tech Corp');
    expect(techCorp).toBeDefined();
    expect(techCorp!.industry).toEqual('Technology');
    expect(techCorp!.description).toEqual('A technology company');
    
    // Check second company
    const financeSolutions = result.find(c => c.name === 'Finance Solutions');
    expect(financeSolutions).toBeDefined();
    expect(financeSolutions!.industry).toEqual('Finance');
    expect(financeSolutions!.description).toEqual('Financial services provider');
  });

  it('should handle companies with null fields', async () => {
    // Create company with null industry and description
    await db.insert(companiesTable)
      .values({
        name: testCompany3.name,
        industry: testCompany3.industry,
        description: testCompany3.description
      })
      .execute();

    const result = await getCompanies();

    expect(result).toHaveLength(1);
    expect(result[0].name).toEqual('Basic Company');
    expect(result[0].industry).toBeNull();
    expect(result[0].description).toBeNull();
    expect(result[0].id).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should return companies ordered by creation date', async () => {
    // Create companies with slight delay to ensure different timestamps
    await db.insert(companiesTable)
      .values({
        name: 'First Company',
        industry: 'Industry A',
        description: 'First company created'
      })
      .execute();

    // Small delay to ensure different timestamps
    await new Promise(resolve => setTimeout(resolve, 10));

    await db.insert(companiesTable)
      .values({
        name: 'Second Company',
        industry: 'Industry B',
        description: 'Second company created'
      })
      .execute();

    const result = await getCompanies();

    expect(result).toHaveLength(2);
    expect(result[0].name).toEqual('First Company');
    expect(result[1].name).toEqual('Second Company');
    expect(result[0].created_at.getTime()).toBeLessThanOrEqual(result[1].created_at.getTime());
  });

  it('should include all required company fields', async () => {
    await db.insert(companiesTable)
      .values({
        name: testCompany1.name,
        industry: testCompany1.industry,
        description: testCompany1.description
      })
      .execute();

    const result = await getCompanies();
    const company = result[0];

    // Verify all schema fields are present
    expect(company).toHaveProperty('id');
    expect(company).toHaveProperty('name');
    expect(company).toHaveProperty('industry');
    expect(company).toHaveProperty('description');
    expect(company).toHaveProperty('created_at');
    expect(company).toHaveProperty('updated_at');

    // Verify field types
    expect(typeof company.id).toBe('number');
    expect(typeof company.name).toBe('string');
    expect(company.industry === null || typeof company.industry === 'string').toBe(true);
    expect(company.description === null || typeof company.description === 'string').toBe(true);
    expect(company.created_at).toBeInstanceOf(Date);
    expect(company.updated_at).toBeInstanceOf(Date);
  });
});