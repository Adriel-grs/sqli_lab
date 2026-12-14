import { BadRequestException, Body, Controller, Get, Post, Query } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';

interface CadastroUsuarioBody {
  nome?: unknown;
  email?: unknown;
  senha?: unknown;
}

function isCadastroUsuarioBody(body: unknown): body is CadastroUsuarioBody {
  return typeof body === 'object' && body !== null && !Array.isArray(body);
}

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Post('cadastro')
  async cadastrar(@Body() body: unknown) {
    if (!isCadastroUsuarioBody(body)) {
      throw new BadRequestException('Envie os dados do cliente em formato JSON.');
    }

    return this.usuariosService.cadastrar(body);
  }

  @Get('busca')
  async buscar(@Query('nome') nome: string) {
    return this.usuariosService.buscarPorNomeVulneravel(nome ?? '');
  }
}