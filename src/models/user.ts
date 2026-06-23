import { PrismaClient } from '@prisma/client';

if (!process.env['DATABASE_URL']) {
  throw new Error('DATABASE_URL is not set');
}

const prisma = new PrismaClient({
  accelerateUrl: process.env['DATABASE_URL'],
});

export default prisma.user;