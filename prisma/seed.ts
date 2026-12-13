import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.usuario.createMany({
    data: [
      { nome: 'Ana Teste', email: 'ana@teste.local', senha: 'senha123' },
      { nome: 'Bruno Teste', email: 'bruno@teste.local', senha: 'bruno2024' },
      { nome: 'Carla Teste', email: 'carla@teste.local', senha: 'carla!2024' },
      { nome: 'Admin Teste', email: 'admin@teste.local', senha: 'adminSuperSecreta' },
    ],
    skipDuplicates: true,
  });
    await prisma.configuracaoSistema.upsert({
    where: { chave: 'chave_api_pagamento' },
    update: {},
    create: { chave: 'chave_api_pagamento', valor: 'sk_test_FAKE1234567890' },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });