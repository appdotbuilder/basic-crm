import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type CreateCompanyInput } from '../schema';
import { createCompany } from '../handlers/create_company';
import { eq } from 'drizzle-orm';

// Test input with all fields
const testInput: CreateCompanyInput = {
  name: 'Test Company',
  industry: 'Technology',
  description: 'A company for testing purposes'
};

// Test input with only required fields
const minimalInput: CreateCompanyInput = {
  name: 'Minimal Company',
  industry: null,
  description: null
};

describe('createCompany', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a company with all fields', async () => {
    const result = await createCompany(testInput);

    // Basic field validation
    expect(result.name).toEqual('Test Company');
    expect(result.industry).toEqual('Technology');
    expect(result.description).toEqual('A company for testing purposes');
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a company with minimal fields', async () => {
    const result = await createCompany(minimalInput);

    // Basic field validation
    expect(result.name).toEqual('Minimal Company');
    expect(result.industry).toBeNull();
    expect(result.description).toBeNull();
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe('number');
    expect(result.id).toBeGreaterThan(0);
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save company to database', async () => {
    const result = await createCompany(testInput);

    // Query using proper drizzle syntax
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, result.id))
      .execute();

    expect(companies).toHaveLength(1);
    expect(companies[0].name).toEqual('Test Company');
    expect(companies[0].industry).toEqual('Technology');
    expect(companies[0].description).toEqual('A company for testing purposes');
    expect(companies[0].created_at).toBeInstanceOf(Date);
    expect(companies[0].updated_at).toBeInstanceOf(Date);
  });

  it('should generate unique IDs for multiple companies', async () => {
    const firstCompany = await createCompany({
      name: 'First Company',
      industry: 'Tech',
      description: 'First test company'
    });

    const secondCompany = await createCompany({
      name: 'Second Company',
      industry: 'Finance',
      description: 'Second test company'
    });

    expect(firstCompany.id).not.toEqual(secondCompany.id);
    expect(typeof firstCompany.id).toBe('number');
    expect(typeof secondCompany.id).toBe('number');
  });

  it('should handle special characters in company name', async () => {
    const specialInput: CreateCompanyInput = {
      name: 'Company & Co. Ltd.',
      industry: 'Manufacturing & Services',
      description: 'A company with special chars: @#$%^&*()'
    };

    const result = await createCompany(specialInput);

    expect(result.name).toEqual('Company & Co. Ltd.');
    expect(result.industry).toEqual('Manufacturing & Services');
    expect(result.description).toEqual('A company with special chars: @#$%^&*()');

    // Verify in database
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, result.id))
      .execute();

    expect(companies[0].name).toEqual('Company & Co. Ltd.');
    expect(companies[0].industry).toEqual('Manufacturing & Services');
    expect(companies[0].description).toEqual('A company with special chars: @#$%^&*()');
  });

  it('should set timestamps appropriately', async () => {
    const beforeCreation = new Date();
    const result = await createCompany(testInput);
    const afterCreation = new Date();

    // Timestamps should be within the test execution window
    expect(result.created_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.created_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
    expect(result.updated_at.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
    expect(result.updated_at.getTime()).toBeLessThanOrEqual(afterCreation.getTime());

    // Initially, created_at and updated_at should be very close or equal
    const timeDiff = Math.abs(result.updated_at.getTime() - result.created_at.getTime());
    expect(timeDiff).toBeLessThan(1000); // Less than 1 second difference
  });
});