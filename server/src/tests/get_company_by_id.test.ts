import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type GetByIdInput } from '../schema';
import { getCompanyById } from '../handlers/get_company_by_id';

describe('getCompanyById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return company when found', async () => {
    // Create test company
    const companyData = {
      name: 'Test Company',
      industry: 'Technology',
      description: 'A test technology company'
    };

    const insertResult = await db.insert(companiesTable)
      .values(companyData)
      .returning()
      .execute();

    const createdCompany = insertResult[0];

    // Test getting the company by ID
    const input: GetByIdInput = { id: createdCompany.id };
    const result = await getCompanyById(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdCompany.id);
    expect(result!.name).toEqual('Test Company');
    expect(result!.industry).toEqual('Technology');
    expect(result!.description).toEqual('A test technology company');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when company not found', async () => {
    const input: GetByIdInput = { id: 999 };
    const result = await getCompanyById(input);

    expect(result).toBeNull();
  });

  it('should handle company with null industry and description', async () => {
    // Create company with null optional fields
    const companyData = {
      name: 'Minimal Company',
      industry: null,
      description: null
    };

    const insertResult = await db.insert(companiesTable)
      .values(companyData)
      .returning()
      .execute();

    const createdCompany = insertResult[0];

    // Test getting the company by ID
    const input: GetByIdInput = { id: createdCompany.id };
    const result = await getCompanyById(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdCompany.id);
    expect(result!.name).toEqual('Minimal Company');
    expect(result!.industry).toBeNull();
    expect(result!.description).toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle negative ID gracefully', async () => {
    const input: GetByIdInput = { id: -1 };
    const result = await getCompanyById(input);

    expect(result).toBeNull();
  });

  it('should handle zero ID gracefully', async () => {
    const input: GetByIdInput = { id: 0 };
    const result = await getCompanyById(input);

    expect(result).toBeNull();
  });
});