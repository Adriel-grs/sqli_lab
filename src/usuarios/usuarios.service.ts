import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomBytes, scrypt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

interface CadastroUsuarioInput {
  nome?: unknown;
  email?: unknown;
  senha?: unknown;
}

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async cadastrar({ nome, email, senha }: CadastroUsuarioInput) {
    if (typeof nome !== 'string' || nome.trim().length < 2 || nome.trim().length > 80) {
      throw new BadRequestException('Informe um nome com 2 a 80 caracteres.');
    }

    if (
      typeof email !== 'string' ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      throw new BadRequestException('Informe um e-mail válido.');
    }

    if (typeof senha !== 'string' || senha.length < 8 || senha.length > 128) {
      throw new BadRequestException('A senha deve ter entre 8 e 128 caracteres.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const senhaHash = await this.hashPassword(senha);

    try {
      return await this.prisma.usuario.create({
        data: {
          nome: nome.trim(),
          email: normalizedEmail,
          senha: senhaHash,
        },
        select: {
          id: true,
          nome: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Já existe um cliente cadastrado com este e-mail.');
      }

      throw error;
    }
  }

  async buscar(termo: string) {
    const searchTerm = termo.trim();
    if (!searchTerm) {
      return [];
    }

    const filters: Prisma.UsuarioWhereInput[] = [
      { nome: { contains: searchTerm, mode: 'insensitive' } },
      { email: { contains: searchTerm, mode: 'insensitive' } },
    ];
    const userId = /^\d+$/.test(searchTerm) ? Number(searchTerm) : NaN;
    if (Number.isSafeInteger(userId) && userId > 0) {
      filters.push({ id: userId });
    }

    return this.prisma.usuario.findMany({
      where: { OR: filters },
      select: {
        id: true,
        nome: true,
        email: true,
        createdAt: true,
      },
    });
  }

  private hashPassword(senha: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');

    return new Promise((resolve, reject) => {
      scrypt(senha, salt, 64, (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(`scrypt$${salt}$${derivedKey.toString('hex')}`);
      });
    });
  }
}