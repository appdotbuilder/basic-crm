import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';

// Import schemas
import {
  createCompanyInputSchema,
  updateCompanyInputSchema,
  createContactInputSchema,
  updateContactInputSchema,
  createDealInputSchema,
  updateDealInputSchema,
  deleteInputSchema,
  getByIdInputSchema
} from './schema';

// Import handlers
import { createCompany } from './handlers/create_company';
import { getCompanies } from './handlers/get_companies';
import { getCompanyById } from './handlers/get_company_by_id';
import { updateCompany } from './handlers/update_company';
import { deleteCompany } from './handlers/delete_company';

import { createContact } from './handlers/create_contact';
import { getContacts } from './handlers/get_contacts';
import { getContactById } from './handlers/get_contact_by_id';
import { updateContact } from './handlers/update_contact';
import { deleteContact } from './handlers/delete_contact';

import { createDeal } from './handlers/create_deal';
import { getDeals } from './handlers/get_deals';
import { getDealById } from './handlers/get_deal_by_id';
import { updateDeal } from './handlers/update_deal';
import { deleteDeal } from './handlers/delete_deal';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Company routes
  createCompany: publicProcedure
    .input(createCompanyInputSchema)
    .mutation(({ input }) => createCompany(input)),
  
  getCompanies: publicProcedure
    .query(() => getCompanies()),
  
  getCompanyById: publicProcedure
    .input(getByIdInputSchema)
    .query(({ input }) => getCompanyById(input)),
  
  updateCompany: publicProcedure
    .input(updateCompanyInputSchema)
    .mutation(({ input }) => updateCompany(input)),
  
  deleteCompany: publicProcedure
    .input(deleteInputSchema)
    .mutation(({ input }) => deleteCompany(input)),

  // Contact routes
  createContact: publicProcedure
    .input(createContactInputSchema)
    .mutation(({ input }) => createContact(input)),
  
  getContacts: publicProcedure
    .query(() => getContacts()),
  
  getContactById: publicProcedure
    .input(getByIdInputSchema)
    .query(({ input }) => getContactById(input)),
  
  updateContact: publicProcedure
    .input(updateContactInputSchema)
    .mutation(({ input }) => updateContact(input)),
  
  deleteContact: publicProcedure
    .input(deleteInputSchema)
    .mutation(({ input }) => deleteContact(input)),

  // Deal routes
  createDeal: publicProcedure
    .input(createDealInputSchema)
    .mutation(({ input }) => createDeal(input)),
  
  getDeals: publicProcedure
    .query(() => getDeals()),
  
  getDealById: publicProcedure
    .input(getByIdInputSchema)
    .query(({ input }) => getDealById(input)),
  
  updateDeal: publicProcedure
    .input(updateDealInputSchema)
    .mutation(({ input }) => updateDeal(input)),
  
  deleteDeal: publicProcedure
    .input(deleteInputSchema)
    .mutation(({ input }) => deleteDeal(input)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`CRM TRPC server listening at port: ${port}`);
}

start();