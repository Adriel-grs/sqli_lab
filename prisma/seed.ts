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
  console.log('Seed concluído: usuários fictícios inseridos.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });