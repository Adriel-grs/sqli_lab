import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}


  async buscarPorNomeVulneravel(nome: string) {
    const query = `SELECT id, nome, email, senha FROM "Usuario" WHERE nome LIKE '%${nome}%'`;
    return this.prisma.$queryRawUnsafe(query);
  }
}