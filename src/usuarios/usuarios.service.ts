import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async buscarPorNome(nome: string) {
    return this.prisma.usuario.findMany({
      where: {
        nome: {
          contains: nome,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        nome: true,
        email: true,
        senha: true,
      },
    });
  }
}